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

// Each card's position, so they turn on one after another, plus a mobile popout icon
// in the top-right corner that opens the project link directly.
const cards = [...document.querySelectorAll<HTMLAnchorElement>(".card")];
const mobileCardMode = window.matchMedia(
  "(hover: none) and (pointer: coarse), (orientation: portrait), (max-width: 768px)",
);

const createPopoutIcon = () => {
  const popout = document.createElement("span");
  popout.className = "card-popout";
  popout.setAttribute("aria-hidden", "true");
  popout.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3ZM5 5h6v2H7v10h10v-4h2v6H5V5Z" /></svg>';
  return popout;
};

// Open cards play their map clip from the start; closing one stops and rewinds it. A clip
// that never got a frame stays at 0 and isn't seeked, so its poster doesn't black out.
const setCardOpen = (card: HTMLElement, open: boolean) => {
  card.classList.toggle("is-open", open);
  const clip = card.querySelector<HTMLVideoElement>("video.clip");
  if (!clip) return;
  if (open) {
    if (clip.currentTime !== 0) clip.currentTime = 0;
    clip.play().catch(() => {});
  } else {
    clip.pause();
    if (clip.currentTime !== 0) clip.currentTime = 0;
  }
};

const closeAllCards = (except?: HTMLElement) => {
  for (const card of cards) {
    if (card !== except && card.classList.contains("is-open")) setCardOpen(card, false);
  }
};

cards.forEach((card, index) => {
  card.style.setProperty("--i", String(index));
  card.append(createPopoutIcon());

  // On mobile, tapping a card toggles its title/description overlay and plays its clip
  // instead of navigating; once open, tapping the top-right popout icon opens the project URL.
  card.addEventListener("click", (event) => {
    if (!mobileCardMode.matches) return;
    if (
      card.classList.contains("is-open") &&
      (event.target as Element | null)?.closest(".card-popout")
    ) {
      return;
    }
    event.preventDefault();
    const willOpen = !card.classList.contains("is-open");
    closeAllCards(card);
    setCardOpen(card, willOpen);
  });
});

document.addEventListener("click", (event) => {
  if (!mobileCardMode.matches) return;
  if ((event.target as Element | null)?.closest(".card")) return;
  closeAllCards();
});

mobileCardMode.addEventListener("change", () => {
  if (!mobileCardMode.matches) closeAllCards();
});

// Map clips play from the start while a mouse is over their card, and rewind when it leaves.
// Touch and pen users play them by tapping the card open (see setCardOpen).
for (const card of document.querySelectorAll<HTMLElement>(".card")) {
  const clip = card.querySelector<HTMLVideoElement>("video.clip");
  if (!clip) continue;

  card.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    clip.currentTime = 0;
    clip.play().catch(() => {});
  });

  // Touch browsers fire pointerleave after every tap. Seeking a clip that never loaded makes
  // mobile Safari drop its poster and paint the frame black, so only rewind a mouse-played clip.
  card.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    clip.pause();
    if (clip.currentTime !== 0) clip.currentTime = 0;
  });
}

// Fetch the clips once the page has settled so the first hover starts promptly. Devices
// without a hovering mouse never play them, so they keep the poster and skip the download.
window.addEventListener("load", () => {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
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
