// Slow, faint swirl of the background layers, drawn with WebGL.
//
// The three stacked background images (base, hard-light at 18%, difference at 14%) are drawn
// into one canvas: each is sampled through its own slowly moving distortion, and the CSS blend
// modes are redone in the shader, so with the distortion at zero the canvas matches the static
// <img> stack. The <img>s stay in the page and come back whenever the canvas can't run:
// no WebGL, a lost context, or prefers-reduced-motion.

/** Largest distortion the swirl can produce, in viewport heights. */
const MAX_DISPLACEMENT = 0.016;

// The distortion returns a displacement in viewport-height units for a point p (viewport-height
// units, origin at the screen centre, y down). `s` is a per-layer seed so the layers drift
// slightly apart, which reads as depth rather than a single sheet sliding about.
const WARP_GLSL = /* glsl */ `
  vec2 warp(vec2 p, float t, float s) {
    // Swirl around the centre of the rings in the hard-light image.
    vec2 r = p - u_center;
    float len = length(r);
    // A twist that is strongest ~0.3 viewport heights out and fades away from there,
    // winding one way then the other every ~17 s, plus a much weaker whole-screen twist on a
    // ~24 s cycle so the two drift in and out of step.
    float angle = 0.06 * sin(t * TAU / 16.75 + s) * exp(-len * len / 0.18)
                + 0.004 * len * sin(t * TAU / 24.25 + 0.5 * s);
    float c = cos(angle);
    float sn = sin(angle);
    vec2 rr = vec2(c * r.x - sn * r.y, sn * r.x + c * r.y);
    // A faint ripple travelling outwards through the rings (wavelength 0.7 heights, ~11 s).
    rr *= 1.0 + 0.003 * sin(len * 9.0 - t * TAU / 10.75 + s);
    return rr - r;
  }
`;

/** Frames per second the canvas redraws at. */
const FPS = 30;
/** Highest device-pixel ratio the canvas renders at. */
const MAX_DPR = 1;

// Centre of the rings in hard-light.webp, as a fraction of the image (measured by eye).
const RING_CENTER: [number, number] = [0.565, 0.457];

// Seconds to ease the movement in from nothing, so swapping the <img>s for the canvas is
// seamless.
const EASE_IN_SECONDS = 4;

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT_SHADER = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  #define TAU 6.28318530718
  
  uniform sampler2D u_base;
  uniform sampler2D u_hardLight;
  uniform sampler2D u_difference;
  uniform vec2 u_resolution;   // canvas size in device pixels
  uniform vec2 u_cover;        // screen uv -> image uv scale (object-fit: cover)
  uniform vec2 u_overscan;     // zoom-in that keeps displaced samples on the image
  uniform vec2 u_center;       // swirl centre, viewport-height units from screen centre
  uniform float u_time;        // seconds
  uniform float u_amp;         // 0..1, eases in on start

  ${WARP_GLSL}

  // Screen uv (0..1, y down) plus a displacement in viewport heights -> image uv.
  vec2 imageUv(vec2 uv, vec2 d) {
    vec2 aspect = vec2(u_resolution.x / u_resolution.y, 1.0);
    uv += d / aspect;
    return 0.5 + (uv - 0.5) * u_cover * (1.0 - u_overscan);
  }

  // mix-blend-mode: hard-light (backdrop b, source s), per the Compositing spec.
  vec3 hardLight(vec3 b, vec3 s) {
    vec3 multiply = b * (2.0 * s);
    vec3 screen = b + (2.0 * s - 1.0) - b * (2.0 * s - 1.0);
    return mix(multiply, screen, step(0.5, s));
  }

  // Blend a premultiplied source over a premultiplied backdrop with a blend mode (0 hard-light,
  // 1 difference) and opacity, per the Compositing and Blending spec:
  //   Cs' = (1 - ab) * Cs + ab * B(Cb, Cs);  co = as * Cs' + (1 - as) * ab * Cb.
  vec4 composite(vec4 backdrop, vec4 source, float opacity, int mode) {
    float ab = backdrop.a;
    float as = source.a * opacity;
    vec3 cb = ab > 0.0 ? backdrop.rgb / ab : vec3(0.0);
    vec3 cs = source.a > 0.0 ? source.rgb / source.a : vec3(0.0);
    vec3 blended = mode == 0 ? hardLight(cb, cs) : abs(cb - cs);
    vec3 mixed = (1.0 - ab) * cs + ab * blended;
    return vec4(as * mixed + (1.0 - as) * backdrop.rgb, as + ab * (1.0 - as));
  }

  void main() {
    vec2 uv = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_resolution;
    vec2 aspect = vec2(u_resolution.x / u_resolution.y, 1.0);
    vec2 p = (uv - 0.5) * aspect;

    // The .layers group is isolated, so it starts transparent; the base image is partly
    // transparent too. Track premultiplied colour + alpha like the browser does.
    vec4 group = texture2D(u_base, imageUv(uv, u_amp * warp(p, u_time, 0.0)));

    // Hard-light layer at 18% opacity.
    vec4 hl = texture2D(u_hardLight, imageUv(uv, u_amp * warp(p, u_time, 0.0)));
    group = composite(group, hl, 0.18, 0);

    // Difference layer at 14% opacity.
    vec4 df = texture2D(u_difference, imageUv(uv, u_amp * 0.85 * warp(p, u_time * 0.9, 2.1)));
    group = composite(group, df, 0.14, 1);

    // The group lands on the page's black background.
    gl_FragColor = vec4(group.rgb, 1.0);
  }
`;

export function startBackgroundWarp(layers: HTMLElement) {
  const images = [...layers.querySelectorAll<HTMLImageElement>("img.layer")];
  if (images.length !== 3) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let renderer: Renderer | null = null;
  let starting = false;

  const start = async () => {
    if (renderer || starting || reducedMotion.matches) return;
    starting = true;
    try {
      await Promise.all(images.map((image) => image.decode()));
      if (reducedMotion.matches) return;
      renderer = createRenderer(layers, images, stop);
    } catch (error) {
      console.warn("Background warp unavailable, keeping the static images.", error);
    } finally {
      starting = false;
    }
  };

  const stop = () => {
    renderer?.destroy();
    renderer = null;
  };

  reducedMotion.addEventListener("change", () => (reducedMotion.matches ? stop() : start()));
  start();
}

interface Renderer {
  destroy(): void;
}

function createRenderer(
  layers: HTMLElement,
  images: HTMLImageElement[],
  onFail: () => void,
): Renderer {
  const canvas = document.createElement("canvas");
  canvas.className = "layer layer-warp";
  canvas.setAttribute("aria-hidden", "true");

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  });
  if (!gl) throw new Error("WebGL is unavailable");

  const program = linkProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
  gl.useProgram(program);

  // One triangle that covers the screen.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uResolution = uniform("u_resolution");
  const uCover = uniform("u_cover");
  const uOverscan = uniform("u_overscan");
  const uCenter = uniform("u_center");
  const uTime = uniform("u_time");
  const uAmp = uniform("u_amp");

  const imageWidth = images[0].naturalWidth;
  const imageHeight = images[0].naturalHeight;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;

  // Textures are uploaded at the size the image is actually drawn (cover-scaled, in device
  // pixels), already downscaled by the browser, so plain linear filtering matches the <img>
  // without mipmaps (which WebGL 1 can't build for these non-power-of-two sizes).
  const textures = images.map(() => gl.createTexture());
  let textureWidth = 0;
  const scratch = document.createElement("canvas");
  const scratchContext = scratch.getContext("2d");
  if (!scratchContext) throw new Error("2D canvas is unavailable");

  const uploadTextures = (width: number) => {
    textureWidth = width;
    scratch.width = width;
    scratch.height = Math.round((width * imageHeight) / imageWidth);
    scratchContext.imageSmoothingEnabled = true;
    scratchContext.imageSmoothingQuality = "high";
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    images.forEach((image, index) => {
      scratchContext.clearRect(0, 0, scratch.width, scratch.height);
      scratchContext.drawImage(image, 0, 0, scratch.width, scratch.height);
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scratch);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    // Release the scratch canvas's backing memory.
    scratch.width = scratch.height = 1;
  };
  gl.uniform1i(uniform("u_base"), 0);
  gl.uniform1i(uniform("u_hardLight"), 1);
  gl.uniform1i(uniform("u_difference"), 2);

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const width = Math.max(1, Math.round(layers.clientWidth * dpr));
    const height = Math.max(1, Math.round(layers.clientHeight * dpr));
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);

    const canvasAspect = width / height;
    const imageAspect = imageWidth / imageHeight;
    const cover: [number, number] =
      canvasAspect > imageAspect ? [1, imageAspect / canvasAspect] : [canvasAspect / imageAspect, 1];
    gl.uniform2f(uResolution, width, height);
    gl.uniform2f(uCover, cover[0], cover[1]);

    // Zoom in just enough that the largest displacement never samples past the image edge.
    const margin = 2 * MAX_DISPLACEMENT;
    gl.uniform2f(uOverscan, Math.min(0.5, margin / canvasAspect), Math.min(0.5, margin));

    // Ring centre: image uv -> screen uv -> viewport-height units from the screen centre.
    const centerX = (0.5 + (RING_CENTER[0] - 0.5) / cover[0] - 0.5) * canvasAspect;
    const centerY = 0.5 + (RING_CENTER[1] - 0.5) / cover[1] - 0.5;
    gl.uniform2f(uCenter, centerX, centerY);

    // The image's on-screen width in device pixels; re-upload when it grows well past the
    // texture (a window dragged much bigger), never above the source or GPU limit.
    const drawnWidth = Math.min(imageWidth, maxTextureSize, Math.ceil(Math.max(width / cover[0], 1)));
    if (drawnWidth > textureWidth * 1.15 || textureWidth === 0) uploadTextures(drawnWidth);
  };

  let elapsed = 0; // seconds of movement shown so far; frozen while paused
  let lastNow = 0;
  let lastDraw = 0;
  let frame = 0;
  let running = false;

  const draw = () => {
    const ease = Math.min(1, elapsed / EASE_IN_SECONDS);
    const amp = ease * ease * (3 - 2 * ease);
    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uAmp, amp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (now - lastDraw < 1000 / FPS - 2) return;
    // Cap a single step so a long stall (e.g. a backgrounded tab) doesn't jump.
    elapsed += Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    lastDraw = now;
    draw();
  };

  const play = () => {
    if (running || document.hidden) return;
    running = true;
    lastNow = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const pause = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  const onVisibility = () => (document.hidden ? pause() : play());

  let resizeQueued = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(resizeQueued);
    resizeQueued = requestAnimationFrame(() => {
      resize();
      draw();
    });
  });

  const onContextLost = (event: Event) => {
    event.preventDefault();
    console.warn("Background warp lost its WebGL context, keeping the static images.");
    onFail();
  };

  resize();
  draw();
  const error = gl.getError();
  if (error !== gl.NO_ERROR) throw new Error(`WebGL error ${error}`);

  // The first frame matches the static images, so swap them out only now.
  layers.append(canvas);
  layers.classList.add("is-warping");
  observer.observe(layers);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onContextLost);
  play();

  return {
    destroy() {
      pause();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      layers.classList.remove("is-warping");
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

function linkProgram(gl: WebGLRenderingContext, vertexSource: string, fragmentSource: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Could not create shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed to compile");
    }
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error("Could not create program");
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader program failed to link");
  }
  return program;
}
