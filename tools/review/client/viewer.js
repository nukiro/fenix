// @ts-check
// The viewer's only script, served at /assets/viewer.js (CSP `script-src 'self'`). Plain JS with
// JSDoc types checked by tsc: browsers don't run TypeScript and the viewer has no build step.
// Every page still works without it: it only adds comfort.

const NAV_SCROLL = "fenix-review:nav-scroll";
const OPEN_GROUPS = "fenix-review:open-groups";
const MIN_PANEL_WIDTH = 180;

/**
 * Sets a side panel's width, kept between a minimum and 60% of the window.
 * @param {"nav" | "aside"} panel
 * @param {number} width
 * @returns {number} the width applied
 */
const setPanelWidth = (panel, width) => {
  const clamped = Math.round(Math.min(Math.max(width, MIN_PANEL_WIDTH), window.innerWidth * 0.6));
  document.body.style.setProperty(`--${panel}-width`, `${clamped}px`);
  return clamped;
};

/**
 * Drag a handle (or use the arrow keys on it) to resize the panel it belongs to: the index on the
 * left, the notes on the right.
 * @param {HTMLElement} resizer
 */
const makeResizable = (resizer) => {
  const panel = resizer.dataset.panel === "aside" ? "aside" : "nav";
  const key = `fenix-review:${panel}-width`;
  const saved = Number(localStorage.getItem(key));
  if (saved > 0) setPanelWidth(panel, saved);
  /** @param {number} width */
  const save = (width) => localStorage.setItem(key, String(setPanelWidth(panel, width)));
  // The index starts at the window's left edge and the notes end at its right edge.
  /** @param {number} x */
  const widthAt = (x) => (panel === "nav" ? x : window.innerWidth - x);

  resizer.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add("dragging");
    /** @param {PointerEvent} move */
    const onMove = (move) => save(widthAt(move.clientX));
    const onUp = () => {
      resizer.classList.remove("dragging");
      resizer.removeEventListener("pointermove", onMove);
      resizer.removeEventListener("pointerup", onUp);
    };
    resizer.addEventListener("pointermove", onMove);
    resizer.addEventListener("pointerup", onUp);
  });
  resizer.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -20, ArrowRight: 20 }[event.key];
    const element = document.querySelector(panel);
    if (!step || !element) return;
    // Moving the handle right widens the index and narrows the notes.
    save(element.getBoundingClientRect().width + (panel === "nav" ? step : -step));
  });
};

const makePanelsResizable = () => {
  for (const resizer of document.querySelectorAll(".resizer")) {
    if (resizer instanceof HTMLElement) makeResizable(resizer);
  }
};

/** Keeps Must / Should / Optional folded or open as left; the current file's group stays open. */
const rememberOpenGroups = () => {
  /** @type {Record<string, boolean>} */
  const open = JSON.parse(localStorage.getItem(OPEN_GROUPS) ?? "{}");
  for (const details of document.querySelectorAll("nav details[data-group]")) {
    if (!(details instanceof HTMLDetailsElement)) continue;
    const group = details.dataset.group ?? "";
    const hasCurrent = details.querySelector("[aria-current]") !== null;
    const saved = open[group];
    if (saved !== undefined && !hasCurrent) details.open = saved;
    details.addEventListener("toggle", () => {
      open[group] = details.open;
      localStorage.setItem(OPEN_GROUPS, JSON.stringify(open));
    });
  }
};

/** Each click loads a new page: keep the index scrolled where it was. */
const keepIndexScroll = () => {
  const nav = document.querySelector("nav");
  if (!nav) return;
  nav.scrollTop = Number(sessionStorage.getItem(NAV_SCROLL) ?? 0);
  window.addEventListener("pagehide", () => {
    sessionStorage.setItem(NAV_SCROLL, String(nav.scrollTop));
  });
};

/**
 * @typedef {{ initialize(config: object): void; run(): Promise<void> }} Mermaid
 */

/** Draws the home page's flow. Mermaid is large, so it loads only where a flow is shown. */
const drawFlow = () => {
  if (!document.querySelector("pre.mermaid")) return;
  const script = document.createElement("script");
  script.src = "/assets/mermaid.js";
  script.addEventListener("load", () => {
    const { mermaid } = /** @type {{ mermaid?: Mermaid }} */ (/** @type {unknown} */ (window));
    if (!mermaid) return;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    // `strict`: the flow text is the worker's, so Mermaid sanitizes it and allows no click handlers.
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: dark ? "dark" : "default",
    });
    mermaid.run().catch((error) => console.error(error));
  });
  document.head.append(script);
};

makePanelsResizable();
rememberOpenGroups();
keepIndexScroll();
drawFlow();
