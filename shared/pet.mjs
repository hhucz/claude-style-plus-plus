// Clawd pixel-art sprite player with a vector fallback for unavailable assets.
import { PET_STATES, pickText } from "./presets.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";

const CRAB_FRAME_MS = 80;
const CRAB_GUTTER = 1;
const CRAB_SHEETS = {
  idle: { frames: 24, box: [24, 20, 24, 16], still: 0 },
  "idle-look": { frames: 31, box: [24, 20, 24, 16], still: 0 },
  "idle-wave": { frames: 12, box: [24, 15, 24, 21], still: 0 },
  "idle-laptop": { frames: 43, box: [14, 13, 34, 23], still: 0 },
  thinking: { frames: 48, box: [20, 0, 30, 36], still: 24 },
  typing: { frames: 6, box: [15, 22, 28, 14], still: 0 },
  music: { frames: 16, box: [19, 9, 31, 27], still: 0 },
  conducting: { frames: 24, box: [20, 12, 29, 24], still: 0 },
  building: { frames: 6, box: [15, 19, 28, 17], still: 0 },
  error: { frames: 24, box: [23, 11, 26, 25], still: 4 },
  happy: { frames: 32, box: [18, 6, 34, 30], still: 3 },
  notification: { frames: 16, box: [24, 8, 24, 28], still: 0 },
  compacting: { frames: 20, box: [21, 20, 30, 16], still: 3 },
  sleeping: { frames: 32, box: [18, 1, 31, 35], still: 0 },
  waking: { frames: 12, box: [24, 4, 24, 32], still: 11 },
  "poke-left": { frames: 10, box: [24, 20, 27, 16], still: 0 },
  "poke-right": { frames: 10, box: [21, 20, 27, 16], still: 0 },
  tickle: { frames: 16, box: [23, 18, 26, 18], still: 0 },
  drag: { frames: 8, box: [23, 12, 26, 22], still: 0 },
};

const CRAB_IDLE_EXTRAS = ["idle-look", "idle-wave", "idle-laptop"];

const imageStatusCache = new Map();

function preloadImage(url) {
  if (!url) return Promise.resolve(false);
  const cached = imageStatusCache.get(url);
  if (cached === "ok") return Promise.resolve(true);
  if (cached === "fail") return Promise.resolve(false);
  if (cached && typeof cached.then === "function") return cached;
  const p = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      imageStatusCache.set(url, "ok");
      resolve(true);
    };
    img.onerror = () => {
      imageStatusCache.set(url, "fail");
      resolve(false);
    };
    img.src = url;
  });
  imageStatusCache.set(url, p);
  return p;
}

export const PET_CSS = `
.cs-pet-root {
  --cs-pet-accent: #D97757;
  --cs-pet-ink: #161616;
  --cs-pet-ink-mask: #91888B;
  --cs-pet-surface: #FFFFFF;
  --cs-pet-border: rgba(22, 22, 22, 0.14);
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  -webkit-user-select: none;
  pointer-events: none;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.cs-pet-btn {
  position: relative;
  pointer-events: auto;
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  width: 52px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--cs-pet-accent);
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.14));
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  outline: none;
}
.cs-pet-root[data-size="sm"] .cs-pet-btn { width: 38px; height: 32px; }
.cs-pet-root[data-size="lg"] .cs-pet-btn { width: 108px; height: 92px; }

/* Pixel-art sprite sizing */
.cs-pet-root[data-render="sprite"] .cs-pet-btn {
  width: 96px;
  height: 76px;
  filter: none;
}
.cs-pet-root[data-render="sprite"][data-size="sm"] .cs-pet-btn {
  width: 48px;
  height: 38px;
}
.cs-pet-root[data-render="sprite"][data-size="lg"] .cs-pet-btn {
  width: 132px;
  height: 112px;
}
.cs-pet-btn:hover { transform: translateY(-2px) scale(1.04); }
.cs-pet-btn:active { transform: translateY(1px) scale(0.96); }
.cs-pet-btn:focus-visible { outline: 2px solid var(--cs-pet-accent); border-radius: 10px; }

.cs-pet-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
  display: block;
}

/* Pixel-art sprite viewport & strip (exact dsh-claude-style 2px/cell math) */
.cs-pet-sprite-wrap {
  position: relative;
  display: none;
  pointer-events: none;
  transform-origin: center bottom;
  flex: 0 0 auto;
}
.cs-pet-root[data-render="sprite"] .cs-pet-sprite-wrap { display: block; }
.cs-pet-root[data-render="sprite"] .cs-pet-svg { display: none; }

.cs-pet-sprite-window {
  position: absolute;
  left: calc(var(--cs-ms-x, 0) * 2px);
  top: calc(var(--cs-ms-y, 0) * 2px);
  width: calc(var(--cs-ms-w, 0) * 2px);
  height: calc(var(--cs-ms-h, 0) * 2px);
  overflow: hidden;
}
.cs-pet-sprite-strip {
  position: relative;
  display: block;
  width: calc(var(--cs-ms-cell-w, 0) * var(--cs-ms-cols, 8) * 2px);
  height: calc(var(--cs-ms-strip-h, 0) * 2px);
  background-image: var(--cs-ms-sheet, none);
  background-repeat: no-repeat;
  background-size: calc(var(--cs-ms-cell-w, 0) * var(--cs-ms-cols, 8) * 2px) auto;
  will-change: transform;
  image-rendering: pixelated;
}
.cs-pet-sprite-strip::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--cs-pet-ink-mask, #91888B);
  -webkit-mask: var(--cs-ms-ink, none) no-repeat 0 0 / 100% 100%;
  mask: var(--cs-ms-ink, none) no-repeat 0 0 / 100% 100%;
  image-rendering: pixelated;
}

.cs-pet-badge {
  position: absolute;
  top: -4px;
  right: -2px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  line-height: 17px;
  text-align: center;
  background: var(--cs-pet-accent);
  color: #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
  opacity: 0;
  transform: scale(0.6);
  transition: opacity 0.18s ease, transform 0.2s ease;
  pointer-events: none;
  z-index: 3;
}
.cs-pet-root[data-state="notification"] .cs-pet-badge,
.cs-pet-root[data-state="error"] .cs-pet-badge,
.cs-pet-root[data-state="sleeping"] .cs-pet-badge {
  opacity: 1;
  transform: scale(1);
}
.cs-pet-root[data-render="sprite"][data-state="sleeping"] .cs-pet-badge {
  opacity: 0;
}
.cs-pet-root[data-state="error"] .cs-pet-badge { background: #dc2626; }
.cs-pet-root[data-state="sleeping"] .cs-pet-badge {
  background: rgba(30, 41, 59, 0.88);
  color: #e2e8f0;
  font-size: 9px;
}

.cs-pet-bubble {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  white-space: nowrap;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--cs-pet-ink);
  background: var(--cs-pet-surface);
  border: 1px solid var(--cs-pet-border);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
  z-index: 5;
}
.cs-pet-root[data-bubble-visible="true"] .cs-pet-bubble,
.cs-pet-btn:hover + .cs-pet-bubble {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

@keyframes cs-pet-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-2px) scaleY(1.03); }
}
@keyframes cs-pet-think {
  0%, 100% { transform: translateY(0) rotate(-3deg); }
  50% { transform: translateY(-4px) rotate(3deg); }
}
@keyframes cs-pet-type {
  0%, 100% { transform: translateY(0) scale(1); }
  25% { transform: translateY(-2px) rotate(-2deg); }
  75% { transform: translateY(-1px) rotate(2deg); }
}
@keyframes cs-pet-conduct {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-5px) scale(1.06); }
}
@keyframes cs-pet-notify {
  0%, 100% { transform: translateY(0); }
  20% { transform: translateY(-7px); }
  40% { transform: translateY(0); }
  60% { transform: translateY(-4px); }
}
@keyframes cs-pet-error {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-3px); }
  40% { transform: translateX(3px); }
  60% { transform: translateX(-2px); }
  80% { transform: translateX(2px); }
}
@keyframes cs-pet-happy {
  0% { transform: translateY(0) scale(1); }
  30% { transform: translateY(-9px) scale(1.1); }
  60% { transform: translateY(-2px) scale(0.97); }
  80% { transform: translateY(-6px) scale(1.05); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes cs-pet-sleep {
  0%, 100% { transform: translateY(2px) scale(0.97, 0.94); opacity: 0.86; }
  50% { transform: translateY(3px) scale(1, 0.91); opacity: 0.96; }
}
@keyframes cs-claw-snip {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-12deg); }
}
@keyframes cs-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  96% { transform: scaleY(0.12); }
}
@keyframes cs-orbit {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes cs-poke-jump {
  0% { transform: translateY(0) scale(1); }
  35% { transform: translateY(-12px) scale(1.14) rotate(-6deg); }
  70% { transform: translateY(1px) scale(0.94) rotate(4deg); }
  100% { transform: translateY(0) scale(1); }
}

.cs-pet-body { transform-origin: center 75%; }
.cs-pet-eyes { transform-origin: center; animation: cs-blink 4.6s infinite; }
.cs-pet-arm-l { transform-origin: 26% 62%; }
.cs-pet-arm-r { transform-origin: 74% 62%; }
.cs-pet-orbit { transform-origin: 50% 50%; }

.cs-pet-root[data-state="idle"] .cs-pet-body { animation: cs-pet-breathe 3s ease-in-out infinite; }
.cs-pet-root[data-state="thinking"] .cs-pet-body { animation: cs-pet-think 1.3s ease-in-out infinite; }
.cs-pet-root[data-state="typing"] .cs-pet-body { animation: cs-pet-type 0.45s ease-in-out infinite; }
.cs-pet-root[data-state="typing"] .cs-pet-arm-l { animation: cs-claw-snip 0.35s ease-in-out infinite; }
.cs-pet-root[data-state="typing"] .cs-pet-arm-r { animation: cs-claw-snip 0.35s ease-in-out infinite reverse; }
.cs-pet-root[data-state="conducting"] .cs-pet-body { animation: cs-pet-conduct 0.9s ease-in-out infinite; }
.cs-pet-root[data-state="conducting"] .cs-pet-orbit { animation: cs-orbit 2.8s linear infinite; }
.cs-pet-root[data-state="conducting"] .cs-pet-arm-l { animation: cs-claw-snip 0.6s ease-in-out infinite; }
.cs-pet-root[data-state="conducting"] .cs-pet-arm-r { animation: cs-claw-snip 0.6s ease-in-out infinite reverse; }
.cs-pet-root[data-state="notification"] .cs-pet-body { animation: cs-pet-notify 1.4s ease-in-out infinite; }
.cs-pet-root[data-state="error"] .cs-pet-body { animation: cs-pet-error 0.45s ease-in-out 2; }
.cs-pet-root[data-state="happy"] .cs-pet-body { animation: cs-pet-happy 0.9s ease-in-out 2; }
.cs-pet-root[data-state="sleeping"] .cs-pet-body { animation: cs-pet-sleep 2.8s ease-in-out infinite; }
.cs-pet-root[data-state="sleeping"] .cs-pet-eyes { transform: scaleY(0.14); animation: none; }
.cs-pet-root[data-render="vector"][data-poked="true"] .cs-pet-btn { animation: cs-poke-jump 0.55s cubic-bezier(0.34, 1.56, 0.64, 1); }

.cs-pet-root[data-reduce-motion="true"] * {
  animation: none !important;
  transition: none !important;
}
`;

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) node.appendChild(c);
  return node;
}

function addStateFX(body, state) {
  if (state === "happy") {
    body.appendChild(el("path", { d: "M12 7 L14 3 L16 7 L14 11 Z", fill: "#FBBF24" }));
    body.appendChild(el("path", { d: "M48 7 L50 3 L52 7 L50 11 Z", fill: "#FBBF24" }));
  } else if (state === "error") {
    body.appendChild(el("path", { d: "M47 10 Q51 14 48 18 Q44 15 47 10 Z", fill: "#60A5FA" }));
  } else if (state === "notification") {
    body.appendChild(el("circle", { cx: 32, cy: 4, r: 2.2, fill: "#F59E0B" }));
  }
}

function buildCrabSvg(state) {
  const coral = "#D97757";
  const coralDark = "#B55638";
  const coralLight = "#F09B7E";
  const body = el("g", { class: "cs-pet-body" }, [
    el("rect", { x: 19, y: 12, width: 26, height: 18, rx: 4, fill: coral }),
    el("rect", { x: 22, y: 12, width: 20, height: 4, rx: 2, fill: coralLight, opacity: "0.75" }),
    el("g", { class: "cs-pet-arm-l" }, [
      el("rect", { x: 10, y: 16, width: 8, height: 10, rx: 2, fill: coral }),
      el("rect", { x: 8, y: 11.5, width: 5, height: 6.5, rx: 1.5, fill: coralDark }),
      el("rect", { x: 14, y: 11.5, width: 5, height: 6.5, rx: 1.5, fill: coral }),
    ]),
    el("g", { class: "cs-pet-arm-r" }, [
      el("rect", { x: 46, y: 16, width: 8, height: 10, rx: 2, fill: coral }),
      el("rect", { x: 45, y: 11.5, width: 5, height: 6.5, rx: 1.5, fill: coral }),
      el("rect", { x: 51, y: 11.5, width: 5, height: 6.5, rx: 1.5, fill: coralDark }),
    ]),
    el("rect", { x: 21, y: 30, width: 4, height: 8, rx: 1.5, fill: coralDark }),
    el("rect", { x: 27, y: 30, width: 4, height: 9, rx: 1.5, fill: coralDark }),
    el("rect", { x: 33, y: 30, width: 4, height: 9, rx: 1.5, fill: coralDark }),
    el("rect", { x: 39, y: 30, width: 4, height: 8, rx: 1.5, fill: coralDark }),
    el("g", { class: "cs-pet-eyes" }, [
      el("rect", { x: 24.5, y: 18, width: 4.2, height: 5, rx: 1, fill: "#181412" }),
      el("rect", { x: 35.3, y: 18, width: 4.2, height: 5, rx: 1, fill: "#181412" }),
      el("rect", { x: 25.5, y: 18.6, width: 1.6, height: 1.6, rx: 0.7, fill: "#FFFFFF" }),
      el("rect", { x: 36.3, y: 18.6, width: 1.6, height: 1.6, rx: 0.7, fill: "#FFFFFF" }),
    ]),
    el("rect", { x: 21, y: 23.5, width: 3.5, height: 2, rx: 1, fill: "#FCA5A5", opacity: "0.8" }),
    el("rect", { x: 39.5, y: 23.5, width: 3.5, height: 2, rx: 1, fill: "#FCA5A5", opacity: "0.8" }),
  ]);

  if (state === "typing" || state === "conducting") {
    body.appendChild(el("rect", { x: 22, y: 28.5, width: 20, height: 10.5, rx: 2, fill: "#1E293B", stroke: "#E2E8F0", "stroke-width": 1.2 }));
    body.appendChild(el("circle", { cx: 32, cy: 33.8, r: 1.7, fill: "#F8FAFC" }));
  }
  if (state === "happy") {
    body.appendChild(el("path", { d: "M29 25.5 Q32 28.5 35 25.5", fill: "none", stroke: "#181412", "stroke-width": 1.6, "stroke-linecap": "round" }));
  }
  addStateFX(body, state);
  if (state === "thinking" || state === "conducting") {
    const orbit = el("g", { class: "cs-pet-orbit" }, [
      el("circle", { cx: 32, cy: 4.5, r: 2.2, fill: "#FBBF24" }),
      el("circle", { cx: 56, cy: 22, r: 1.8, fill: "#60A5FA" }),
    ]);
    return [orbit, body];
  }
  return [body];
}

function stateBadgeText(state) {
  if (state === "notification") return "!";
  if (state === "error") return "×";
  if (state === "sleeping") return "Zz";
  return "";
}

function computeSpriteScale(size) {
  if (size === "sm") return 0.46;
  if (size === "lg") return 1.24;
  return 0.92;
}

/** Create a Clawd companion usable in Light DOM or Shadow DOM. */
export function createAnimatedPet(options = {}) {
  const root = document.createElement("div");
  root.className = "cs-pet-root";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cs-pet-btn";

  const spriteWrap = document.createElement("span");
  spriteWrap.className = "cs-pet-sprite-wrap";
  spriteWrap.setAttribute("aria-hidden", "true");
  const spriteWindow = document.createElement("span");
  spriteWindow.className = "cs-pet-sprite-window";
  const spriteStrip = document.createElement("span");
  spriteStrip.className = "cs-pet-sprite-strip";
  spriteWindow.appendChild(spriteStrip);
  spriteWrap.appendChild(spriteWindow);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 64 42");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("cs-pet-svg");

  const badge = document.createElement("span");
  badge.className = "cs-pet-badge";

  const bubble = document.createElement("div");
  bubble.className = "cs-pet-bubble";

  btn.appendChild(spriteWrap);
  btn.appendChild(svg);
  btn.appendChild(badge);
  root.appendChild(btn);
  root.appendChild(bubble);

  const resolveAssetUrl = typeof options.resolveAssetUrl === "function" ? options.resolveAssetUrl : null;
  let currentState = options.state || "idle";
  let currentSize = options.size || "md";
  let currentLocale = options.locale || "en";
  let showChatter = options.chatter !== false;
  let reduceMotion = Boolean(options.reduceMotion);
  let customBubble = "";
  let pokeTimer = null;
  let bubbleTimer = null;
  let idleExtraTimer = null;
  let reactionKey = null;
  let extraKey = null;
  let activeAnim = null;
  let activeSheetKey = null;
  let renderSeq = 0;
  let destroyed = false;
  let recentClickTimes = [];

  function cancelSpriteAnim() {
    if (activeAnim) {
      try {
        activeAnim.cancel();
      } catch {
        // Ignore already-finished animation cancellation errors.
      }
      activeAnim = null;
    }
  }

  function clearIdleExtraTimer() {
    if (idleExtraTimer) {
      clearTimeout(idleExtraTimer);
      idleExtraTimer = null;
    }
  }

  function renderSvg() {
    svg.replaceChildren(...buildCrabSvg(currentState));
  }

  const resolvedUrlCache = new Map();

  async function resolveUrl(relPath) {
    if (!resolveAssetUrl) return null;
    if (resolvedUrlCache.has(relPath)) return resolvedUrlCache.get(relPath);
    try {
      const val = await Promise.resolve(resolveAssetUrl(relPath));
      const str = typeof val === "string" && val.length > 0 ? val : null;
      resolvedUrlCache.set(relPath, str);
      return str;
    } catch {
      resolvedUrlCache.set(relPath, null);
      return null;
    }
  }

  async function getSheetUrls(key) {
    const body = await resolveUrl(`assets/mascot/crab/${key}.png`);
    if (!body) return null;
    const ink = await resolveUrl(`assets/mascot/crab/${key}-ink.png`);
    return { body, ink };
  }

  function frameTransform(sheet, frame) {
    const cellW = sheet.box[2] + CRAB_GUTTER * 2;
    const cellH = sheet.box[3] + CRAB_GUTTER * 2;
    const x = -((frame % 8) * cellW + CRAB_GUTTER) * 2;
    const y = -(Math.floor(frame / 8) * cellH + CRAB_GUTTER) * 2;
    return `translate(${x}px, ${y}px)`;
  }

  function scheduleIdleExtra() {
    clearIdleExtraTimer();
    if (destroyed || reduceMotion || currentState !== "idle" || reactionKey) return;
    const delay = 7500 + Math.floor(Math.random() * 8500);
    idleExtraTimer = setTimeout(() => {
      idleExtraTimer = null;
      if (destroyed || currentState !== "idle" || reactionKey || reduceMotion || document.hidden) return;
      extraKey = CRAB_IDLE_EXTRAS[Math.floor(Math.random() * CRAB_IDLE_EXTRAS.length)];
      syncSprite(true);
    }, delay);
  }

  function applySpriteKey(key, mode, urls) {
    const sheet = CRAB_SHEETS[key];
    const cellW = sheet.box[2] + CRAB_GUTTER * 2;
    const cellH = sheet.box[3] + CRAB_GUTTER * 2;
    const rows = Math.ceil(sheet.frames / 8);

    spriteWrap.style.width = "104px";
    spriteWrap.style.height = "72px";
    spriteWrap.style.transform = `scale(${computeSpriteScale(currentSize)})`;
    spriteWindow.style.setProperty("--cs-ms-x", String(sheet.box[0]));
    spriteWindow.style.setProperty("--cs-ms-y", String(sheet.box[1]));
    spriteWindow.style.setProperty("--cs-ms-w", String(sheet.box[2]));
    spriteWindow.style.setProperty("--cs-ms-h", String(sheet.box[3]));
    spriteStrip.style.setProperty("--cs-ms-cell-w", String(cellW));
    spriteStrip.style.setProperty("--cs-ms-strip-h", String(cellH * rows));
    spriteStrip.style.setProperty("--cs-ms-sheet", `url("${urls.body}")`);
    if (urls.ink) spriteStrip.style.setProperty("--cs-ms-ink", `url("${urls.ink}")`);
    else spriteStrip.style.removeProperty("--cs-ms-ink");

    root.setAttribute("data-render", "sprite");
    activeSheetKey = key;

    cancelSpriteAnim();
    if (reduceMotion && mode !== "once") {
      spriteStrip.style.transform = frameTransform(sheet, sheet.still);
      return;
    }

    spriteStrip.style.transform = "";
    const keyframes = [];
    const duration = sheet.frames * CRAB_FRAME_MS;
    for (let f = 0; f < sheet.frames; f += 1) {
      keyframes.push({ offset: f / sheet.frames, transform: frameTransform(sheet, f), easing: "steps(1)" });
    }
    keyframes.push({ offset: 1, transform: frameTransform(sheet, mode === "loop" ? 0 : sheet.frames - 1) });

    if (typeof spriteStrip.animate === "function") {
      const anim = spriteStrip.animate(keyframes, {
        duration: Math.max(120, duration),
        iterations: mode === "loop" ? Infinity : 1,
        fill: "forwards",
      });
      activeAnim = anim;
      if (document.hidden) anim.pause();
      if (mode === "once") {
        anim.finished.then(
          () => {
            if (destroyed || activeAnim !== anim) return;
            if (reactionKey === key) reactionKey = null;
            if (extraKey === key) extraKey = null;
            syncSprite(true);
          },
          () => {}
        );
      }
    } else {
      spriteStrip.style.transform = frameTransform(sheet, sheet.still);
    }
  }

  function syncSprite(force = false) {
    if (!resolveAssetUrl) {
      root.setAttribute("data-render", "vector");
      return;
    }

    const desiredKey = reactionKey || (currentState === "idle" && extraKey ? extraKey : currentState);
    const key = CRAB_SHEETS[desiredKey] ? desiredKey : "idle";
    const mode = reactionKey || (currentState === "idle" && extraKey) ? "once" : "loop";

    if (!force && activeSheetKey === key) {
      spriteWrap.style.transform = `scale(${computeSpriteScale(currentSize)})`;
      if (currentState === "idle" && !reactionKey && !extraKey) scheduleIdleExtra();
      return;
    }

    const seq = ++renderSeq;
    getSheetUrls(key)
      .then((urls) => {
        if (destroyed || seq !== renderSeq) return;
        if (!urls) {
          root.setAttribute("data-render", "vector");
          renderSvg();
          return;
        }
        const jobs = [preloadImage(urls.body)];
        if (urls.ink) jobs.push(preloadImage(urls.ink));
        return Promise.all(jobs).then((results) => {
          if (destroyed || seq !== renderSeq) return;
          if (results.every(Boolean)) {
            applySpriteKey(key, mode, urls);
            if (currentState === "idle" && !reactionKey && !extraKey) scheduleIdleExtra();
          } else {
            if (reactionKey === key) reactionKey = null;
            if (extraKey === key) extraKey = null;
            cancelSpriteAnim();
            activeSheetKey = null;
            root.setAttribute("data-render", "vector");
            renderSvg();
          }
        });
      })
      .catch(() => {
        if (destroyed || seq !== renderSeq) return;
        root.setAttribute("data-render", "vector");
        renderSvg();
      });
  }

  function updateLabels() {
    const info = PET_STATES.find((s) => s.id === currentState) || PET_STATES[0];
    const titleText = customBubble || pickText(info.bubble, currentLocale);
    bubble.textContent = titleText;
    btn.title = titleText;
    btn.setAttribute("aria-label", titleText);
    badge.textContent = stateBadgeText(currentState);
  }

  function update(next = {}) {
    let spriteDirty = false;
    let svgDirty = false;
    const prevState = currentState;

    if (next.state !== undefined && next.state !== currentState) {
      currentState = next.state;
      extraKey = null;
      if (prevState === "sleeping" && next.state !== "sleeping" && !reduceMotion) {
        reactionKey = "waking";
      } else if (next.state !== "idle") {
        reactionKey = null;
      }
      spriteDirty = true;
      svgDirty = true;
    }
    if (next.size !== undefined && next.size !== currentSize) {
      currentSize = next.size;
      root.setAttribute("data-size", currentSize);
      spriteDirty = true;
    }
    if (next.reduceMotion !== undefined) {
      const rm = Boolean(next.reduceMotion);
      if (rm !== reduceMotion) {
        reduceMotion = rm;
        spriteDirty = true;
      }
      root.setAttribute("data-reduce-motion", String(rm));
    }
    if (next.locale !== undefined) currentLocale = next.locale;
    if (next.chatter !== undefined) showChatter = Boolean(next.chatter);
    if (next.accent) root.style.setProperty("--cs-pet-accent", next.accent);
    if (next.ink) root.style.setProperty("--cs-pet-ink", next.ink);
    if (next.muted) root.style.setProperty("--cs-pet-ink-mask", next.muted);
    if (next.surface) root.style.setProperty("--cs-pet-surface", next.surface);
    if (next.border) root.style.setProperty("--cs-pet-border", next.border);

    root.setAttribute("data-state", currentState);
    if (next.bubbleText !== undefined) customBubble = next.bubbleText;

    if (svgDirty || svg.childNodes.length === 0) renderSvg();
    if (spriteDirty || !root.hasAttribute("data-render")) syncSprite(spriteDirty);
    updateLabels();
  }

  function flashBubble(text, ms = 2400) {
    if (!showChatter) return;
    if (text) customBubble = text;
    updateLabels();
    root.setAttribute("data-bubble-visible", "true");
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      customBubble = "";
      root.removeAttribute("data-bubble-visible");
      updateLabels();
    }, ms);
  }

  function poke(quipText, side = "left") {
    const now = Date.now();
    recentClickTimes = recentClickTimes.filter((t) => now - t < 480);
    recentClickTimes.push(now);

    if (root.getAttribute("data-render") === "sprite") {
      reactionKey = recentClickTimes.length >= 4 ? "tickle" : (side === "right" ? "poke-right" : "poke-left");
      if (recentClickTimes.length >= 4) recentClickTimes = [];
      syncSprite(true);
    } else {
      root.setAttribute("data-poked", "true");
      if (pokeTimer) clearTimeout(pokeTimer);
      pokeTimer = setTimeout(() => root.removeAttribute("data-poked"), 580);
    }
    if (quipText) flashBubble(quipText, 2200);
  }

  if (typeof options.onClick === "function") {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const rect = btn.getBoundingClientRect();
      const side = ev.clientX > rect.left + rect.width / 2 ? "right" : "left";
      options.onClick(ev, side);
    });
  }

  const onVisibilityChange = () => {
    if (document.hidden) activeAnim?.pause();
    else activeAnim?.play();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  update(options);

  return {
    el: root,
    button: btn,
    update,
    flashBubble,
    poke,
    getState: () => currentState,
    destroy: () => {
      destroyed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearIdleExtraTimer();
      cancelSpriteAnim();
      if (pokeTimer) clearTimeout(pokeTimer);
      if (bubbleTimer) clearTimeout(bubbleTimer);
    },
  };
}
