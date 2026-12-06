import "./styles.css";
import { startBackgroundWarp } from "./background-warp";

const root = document.documentElement;

const layers = document.querySelector<HTMLElement>(".layers");
if (layers) startBackgroundWarp(layers);

// The serif text is fitted to Times New Roman; switch to the Tinos fit when it isn't installed.
const loadFont = (family: string) =>
  document.fonts.load(`16px "${family}"`).then(
    (faces) => faces.length > 0,
    () => false,
  );

Promise.all([loadFont("Mockup Serif"), loadFont("Tinos"), loadFont("DejaVu Sans Mono")]).then(
  ([hasTimes]) => {
    if (!hasTimes) root.classList.add("no-times");
    root.classList.add("fonts-ready");
  },
);

// Each card's position, so they turn on one after another.
document.querySelectorAll<HTMLElement>(".card").forEach((card, index) => {
  card.style.setProperty("--i", String(index));
});

// Map clips play from the start while a mouse is over their card, and rewind when it leaves.
// Touch and pen users keep the still first frame.
for (const card of document.querySelectorAll<HTMLElement>(".card")) {
  const clip = card.querySelector<HTMLVideoElement>("video.clip");
  if (!clip) continue;

  card.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  });

  card.addEventListener("pointerleave", () => {
    clip.pause();
    clip.currentTime = 0;
  });
}

// Fetch the clips once the page has settled so the first hover starts promptly.
window.addEventListener("load", () => {
  const preloadClips = () => {
    for (const clip of document.querySelectorAll<HTMLVideoElement>("video.clip")) {
      clip.preload = "auto";
    }
  };
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(preloadClips);
  else setTimeout(preloadClips, 1500);
});

// Clicking the email copies it rather than opening a mail app.
const email = document.querySelector<HTMLButtonElement>(".email");
let copiedTimer: number | undefined;
email?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(email.dataset.email ?? "");
  } catch {
    return;
  }
  email.classList.add("copied");
  clearTimeout(copiedTimer);
  copiedTimer = window.setTimeout(() => email.classList.remove("copied"), 1500);
});
