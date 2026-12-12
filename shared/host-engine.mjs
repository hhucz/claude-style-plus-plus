// Live companion engine for CodexHost Web.
// Fixes dark-theme attribute detection, user-turn outline filtering, scroll diffing,
// keyboard turn jumping (Alt+ArrowUp / Alt+ArrowDown), and clean AbortSignal teardown.

import {
  DEFAULT_SETTINGS,
  getPreset,
  loadBundledFontsCss,
  normalizeSettings,
  pickText,
} from "./presets.mjs";
import { PET_CSS, createAnimatedPet } from "./pet.mjs";
import { playCue } from "./sound.mjs";

export const OVERLAY_CSS = `
${PET_CSS}

.cs-overlay-layer {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

@keyframes cs-drawer-in {
  from {
    opacity: 0;
    transform: translate3d(6px, -50%, 0) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translate3d(0, -50%, 0) scale(1);
  }
}

.cs-pet-perch {
  position: fixed;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
  transform: translate3d(var(--cs-perch-x, 0px), var(--cs-perch-y, 0px), 0);
  transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 2;
}
.cs-pet-perch[data-hidden="true"] {
  opacity: 0;
  transform: translate3d(var(--cs-perch-x, 0px), calc(var(--cs-perch-y, 0px) + 5px), 0) scale(0.95);
  transition: transform 140ms cubic-bezier(0.4, 0, 1, 1), opacity 140ms cubic-bezier(0.4, 0, 1, 1), visibility 140ms step-end;
  visibility: hidden;
}
.cs-pet-perch[data-hidden="true"] .cs-pet-btn {
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .cs-pet-perch, .cs-pet-perch[data-hidden="true"] { transition: none; }
  .cs-nav-rail .cs-nav-drawer { animation: none !important; }
}
.cs-pet-perch[data-state="thinking"] .cs-pet-btn,
.cs-pet-perch[data-state="conducting"] .cs-pet-btn {
  filter:
    drop-shadow(0 4px 12px color-mix(in srgb, var(--cs-ov-accent, #D97757) 42%, transparent))
    drop-shadow(0 2px 6px rgba(0, 0, 0, 0.14));
}
.cs-pet-mini-btn {
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.72;
  cursor: pointer;
  padding: 2px 5px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.2;
}
.cs-pet-mini-btn:hover {
  opacity: 1;
  background: rgba(128, 128, 128, 0.14);
}

/* Message Navigator Rail */
.cs-nav-rail {
  position: fixed;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  pointer-events: none;
  z-index: 1;
}
.cs-nav-ticks {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  padding: 8px 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--cs-ov-surface, #fff) 48%, transparent);
  border: 1px solid color-mix(in srgb, var(--cs-ov-border, rgba(0, 0, 0, 0.1)) 65%, transparent);
  backdrop-filter: blur(14px) saturate(1.35);
  -webkit-backdrop-filter: blur(14px) saturate(1.35);
  pointer-events: auto;
  cursor: pointer;
}
.cs-nav-tick {
  width: 12px;
  height: 3px;
  border-radius: 999px;
  border: 0;
  padding: 0;
  background: var(--cs-ov-muted, #8c887e);
  opacity: 0.45;
  cursor: pointer;
  transition: width 0.15s ease, opacity 0.15s ease, background-color 0.15s ease;
}
.cs-nav-tick:hover,
.cs-nav-tick[data-active="true"] {
  width: 20px;
  opacity: 1;
  background: var(--cs-ov-accent, #D97757);
}
.cs-nav-drawer {
  position: absolute;
  right: calc(100% + 8px);
  top: 50%;
  transform: translateY(-50%);
  width: 254px;
  max-height: 340px;
  overflow-y: auto;
  padding: 8px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--cs-ov-surface, #fff) 72%, transparent);
  border: 1px solid color-mix(in srgb, var(--cs-ov-border, rgba(0, 0, 0, 0.14)) 75%, transparent);
  backdrop-filter: blur(18px) saturate(1.4);
  -webkit-backdrop-filter: blur(18px) saturate(1.4);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  color: var(--cs-ov-ink, #161616);
  display: none;
  flex-direction: column;
  gap: 4px;
  pointer-events: auto;
}
.cs-nav-rail:hover .cs-nav-drawer,
.cs-nav-rail:focus-within .cs-nav-drawer,
.cs-nav-rail[data-pinned="true"] .cs-nav-drawer {
  display: flex;
  animation: cs-drawer-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.cs-nav-drawer-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px 6px;
  font-size: 11px;
  font-weight: 700;
  opacity: 0.72;
}
.cs-nav-item {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  text-align: left;
  border: 0;
  border-radius: 8px;
  padding: 6px 8px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  line-height: 1.35;
  cursor: pointer;
}
.cs-nav-item:hover {
  background: rgba(128, 128, 128, 0.12);
}
.cs-nav-item[data-active="true"] {
  background: color-mix(in srgb, var(--cs-ov-accent, #D97757) 14%, transparent);
  font-weight: 600;
}
.cs-nav-num {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  opacity: 0.65;
  min-width: 18px;
}
.cs-nav-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
`;

const QUIPS = [
  { en: "Keep shipping!", "zh-CN": "继续稳步推进！" },
  { en: "Looking clean~", "zh-CN": "这版质感很耐看~" },
  { en: "Editorial calm", "zh-CN": "平静、清晰、有序" },
  { en: "One prompt at a time", "zh-CN": "一次一个好想法" },
];

export function isWebDarkDocument(doc) {
  const body = doc?.body;
  if (!body) return false;
  if (body.hasAttribute("data-ds-dark-theme")) {
    return body.getAttribute("data-ds-dark-theme") !== "false";
  }
  return Boolean(body.classList?.contains("ds-dark-theme"));
}

function collectConversationTurns(doc) {
  const nodes = doc.querySelectorAll('[data-chat-turn][data-chat-flow-kind="user"], [data-chat-turn][data-chat-flow-kind="steering"]');

  const out = [];
  for (const node of nodes) {
    if (typeof node.closest === "function" && node.closest("[hidden]")) continue;
    const text = (node.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    out.push({ el: node, preview: text.slice(0, 72) });
  }
  return out;
}

export function startHostCompanion(config) {
  const {
    api,
    mountStyleNode,
    mountOverlayNode,
    detectState,
    resolveAssetUrl,
  } = config;

  const doc = document;
  let settings = normalizeSettings(DEFAULT_SETTINGS);
  let activeMarks = new Set();
  let quipIdx = 0;
  const splitPane = '[data-split-pane="true"]';
  let activeScope = null;
  let activeSession;
  let typingScope = null;
  let typingUntil = 0;
  let lastActivityAt = Date.now();
  let prevRunning = false;
  let happyUntil = 0;
  let lastApprovalNotifyAt = 0;
  let activeTurnIndex = 0;
  let cachedTurns = [];
  let lastTurnsSignature = "";
  let turnsDirty = true;
  let lastPaletteSignature = "";
  let rafId = null;
  let petLocale;
  let lastLocale = doc.documentElement?.lang || navigator.language || "en";

  const styleEl = doc.createElement("style");
  styleEl.setAttribute("data-claude-style-plus-plus-dynamic", "true");
  styleEl.textContent = OVERLAY_CSS;
  mountStyleNode(styleEl);
  if (resolveAssetUrl) {
    loadBundledFontsCss(resolveAssetUrl)
      .then((css) => {
        if (!api.signal.aborted && css) styleEl.textContent = `${OVERLAY_CSS}\n${css}`;
      })
      .catch(() => {});
  }

  const overlayRoot = doc.createElement("div");
  overlayRoot.className = "cs-overlay-layer";
  mountOverlayNode(overlayRoot);

  const perch = doc.createElement("div");
  perch.className = "cs-pet-perch";
  perch.setAttribute("data-hidden", "true");

  const pet = createAnimatedPet({
    resolveAssetUrl,
    state: "idle",
    locale: lastLocale,
    chatter: settings.mascotChatter,
    reduceMotion: settings.reduceMotion,
    onClick: (_ev, side) => {
      lastActivityAt = Date.now();
      const quip = pickText(QUIPS[quipIdx % QUIPS.length], lastLocale);
      quipIdx += 1;
      pet.poke(quip, side);
      playCue(settings.soundCue, "pet");
    },
  });

  perch.appendChild(pet.el);
  overlayRoot.appendChild(perch);

  const navRail = doc.createElement("aside");
  navRail.className = "cs-nav-rail";
  navRail.style.display = "none";
  const navTicks = doc.createElement("div");
  navTicks.className = "cs-nav-ticks";
  const navDrawer = doc.createElement("div");
  navDrawer.className = "cs-nav-drawer";
  navRail.appendChild(navTicks);
  navRail.appendChild(navDrawer);
  overlayRoot.appendChild(navRail);

  function syncDomMarks() {
    const target = doc.documentElement;
    if (!target) return;
    const desired = new Set([
      "active",
      `preset-${settings.themePreset}`,
      `type-${settings.typography}`,
    ]);
    if (settings.reduceMotion) desired.add("reduced-motion");

    for (const prev of activeMarks) {
      if (!desired.has(prev)) api.dom.unmark(target, prev);
    }
    for (const next of desired) {
      if (!activeMarks.has(next)) api.dom.mark(target, next);
    }
    activeMarks = desired;
  }

  function applyPaletteVars() {
    const dark = isWebDarkDocument(doc);
    const palette = getPreset(settings.themePreset);
    const scheme = dark ? palette.dark : palette.light;
    const sig = `${dark ? "d" : "l"}|${palette.accent}|${scheme.text}|${scheme.muted}|${scheme.elevated}|${scheme.border}|${settings.mascotChatter}|${settings.reduceMotion}|${lastLocale}`;
    if (sig === lastPaletteSignature) return;
    lastPaletteSignature = sig;

    overlayRoot.style.setProperty("--cs-ov-accent", palette.accent);
    overlayRoot.style.setProperty("--cs-ov-ink", scheme.text);
    overlayRoot.style.setProperty("--cs-ov-muted", scheme.muted);
    overlayRoot.style.setProperty("--cs-ov-surface", dark ? "rgba(33, 33, 33, 0.92)" : "rgba(255, 255, 255, 0.94)");
    overlayRoot.style.setProperty("--cs-ov-border", scheme.border);
    pet.update({
      chatter: settings.mascotChatter,
      reduceMotion: settings.reduceMotion,
      accent: palette.accent,
      ink: scheme.text,
      muted: scheme.muted,
      surface: scheme.elevated,
      border: scheme.border,
      locale: lastLocale,
    });
  }

  function findVisibleComposer(scope) {
    const selectors = ["[data-composer-card]", "[data-composer-dock]", "[data-composer-input]"];
    for (const sel of selectors) {
      const nodes = scope.querySelectorAll(sel);
      for (const el of nodes) {
        if (el.closest("[hidden], [aria-hidden='true']")) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 180 || rect.height < 28 || rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) <= 0.05) continue;
        const x = Math.min(Math.max(rect.left + rect.width / 2, 4), window.innerWidth - 4);
        const y = Math.min(Math.max(rect.top + Math.min(rect.height / 2, 24), 4), window.innerHeight - 4);
        const hit = doc.elementFromPoint(x, y);
        if (hit && !el.contains(hit) && !hit.contains(el) && !el.parentElement?.contains(hit)) continue;
        return { el, rect };
      }
    }
    return null;
  }

  function scrollToTurn(index) {
    if (cachedTurns.length === 0) return;
    const clamped = Math.max(0, Math.min(cachedTurns.length - 1, index));
    selectTurn(clamped);
    cachedTurns[clamped].el.scrollIntoView({
      behavior: settings.reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  function selectTurn(index) {
    if (index === activeTurnIndex) return;
    navTicks.children[activeTurnIndex]?.removeAttribute("data-active");
    navDrawer.children[activeTurnIndex + 1]?.removeAttribute("data-active");
    activeTurnIndex = index;
    navTicks.children[index]?.setAttribute("data-active", "true");
    navDrawer.children[index + 1]?.setAttribute("data-active", "true");
  }

  function isOverlayBlockingChat() {
    const location = `${window.location.pathname} ${window.location.hash}`;
    if (/\/(?:settings|extensions|plugins)(?:\/|$|\?|#|\s)/i.test(location) ||
        doc.querySelector(".console-root, [data-shortcut-modal='settings']")) return true;
    for (const button of doc.querySelectorAll('button[aria-haspopup="dialog"][aria-expanded="true"]')) {
      if (/设置|Settings/iu.test(button.getAttribute("aria-label") ?? "")) return true;
    }
    const modals = doc.querySelectorAll(
      '[role="dialog"][aria-modal="true"], [data-settings-dialog], [data-settings-page], [data-cx-region="settings"], [data-cx-region="extensions"], [data-cx-extension-page], [data-extension-page]'
    );
    for (const modal of modals) {
      const rect = modal.getBoundingClientRect();
      if (rect.width < 200 || rect.height < 160 || rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
      const style = window.getComputedStyle(modal);
      if (style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0.05) return true;
    }
    return false;
  }

  function syncNavigatorRail(blocked) {
    if (!settings.navigatorRail || blocked) {
      navRail.style.display = "none";
      cachedTurns = [];
      turnsDirty = true;
      lastTurnsSignature = "";
      return;
    }
    const refreshList = turnsDirty;
    if (refreshList) cachedTurns = collectConversationTurns(doc);
    turnsDirty = false;
    const turns = cachedTurns;
    if (turns.length === 0) {
      navRail.style.display = "none";
      lastTurnsSignature = "";
      return;
    }
    navRail.style.display = "flex";

    const midY = window.innerHeight * 0.38;
    let bestIdx = turns.length - 1;
    for (let i = turns.length - 1; i >= 0; i -= 1) {
      const r = turns[i].el.getBoundingClientRect();
      if (r.top <= midY && r.bottom >= 0) {
        bestIdx = i;
        break;
      }
    }
    selectTurn(bestIdx);
    if (!refreshList) return;

    const isZh = lastLocale.toLowerCase().startsWith("zh");
    const sig = `${isZh ? "zh" : "en"}|${turns.map((t) => t.preview).join("\0")}`;
    if (sig === lastTurnsSignature) return;
    lastTurnsSignature = sig;

    navTicks.replaceChildren();
    navDrawer.replaceChildren();

    const hd = doc.createElement("div");
    hd.className = "cs-nav-drawer-hd";
    const hdTitle = doc.createElement("span");
    hdTitle.textContent = isZh ? `对话大纲 (${turns.length})` : `Outline (${turns.length})`;
    const bottomBtn = doc.createElement("button");
    bottomBtn.type = "button";
    bottomBtn.className = "cs-pet-mini-btn";
    bottomBtn.textContent = isZh ? "↓ 底部" : "↓ Bottom";
    bottomBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = cachedTurns[cachedTurns.length - 1]?.el;
      target?.scrollIntoView({ behavior: settings.reduceMotion ? "auto" : "smooth", block: "end" });
    });
    hd.appendChild(hdTitle);
    hd.appendChild(bottomBtn);
    navDrawer.appendChild(hd);

    turns.forEach((turn, i) => {
      const tick = doc.createElement("button");
      tick.type = "button";
      tick.className = "cs-nav-tick";
      tick.title = `#${i + 1} ${turn.preview}`;
      if (i === activeTurnIndex) tick.setAttribute("data-active", "true");
      tick.addEventListener("click", (e) => {
        e.stopPropagation();
        scrollToTurn(i);
      });
      navTicks.appendChild(tick);

      const item = doc.createElement("button");
      item.type = "button";
      item.className = "cs-nav-item";
      if (i === activeTurnIndex) item.setAttribute("data-active", "true");
      const num = doc.createElement("span");
      num.className = "cs-nav-num";
      num.textContent = `#${i + 1}`;
      const txt = doc.createElement("span");
      txt.className = "cs-nav-text";
      txt.textContent = turn.preview;
      item.appendChild(num);
      item.appendChild(txt);
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        scrollToTurn(i);
      });
      navDrawer.appendChild(item);
    });
  }

  function updatePetPlacementAndState(blocked) {
    lastLocale = doc.documentElement?.lang || navigator.language || "en";
    const scope = doc.querySelector(`${splitPane}[data-split-focused="true"]`) ??
      (doc.querySelector(splitPane) ? null : doc);
    const session = scope?.dataset?.splitSession;
    const now = Date.now();
    if (scope !== activeScope || session !== activeSession) {
      if (scope === activeScope || typingScope !== scope) typingScope = null;
      activeScope = scope;
      activeSession = session;
      prevRunning = false;
      happyUntil = 0;
      lastApprovalNotifyAt = 0;
      lastActivityAt = now;
    }
    if (!scope) {
      perch.setAttribute("data-hidden", "true");
      return;
    }
    const info = detectState(scope);

    if (info.approval && now - lastApprovalNotifyAt > 12000) {
      lastApprovalNotifyAt = now;
      playCue(settings.soundCue, "attention");
    }

    if (info.running && !prevRunning) {
      lastActivityAt = now;
    } else if (!info.running && prevRunning) {
      happyUntil = now + 3800;
      lastActivityAt = now;
      playCue(settings.soundCue, info.error ? "error" : "complete");
    }
    prevRunning = Boolean(info.running);

    let nextState = "idle";
    if (info.error) nextState = "error";
    else if (info.approval) nextState = "notification";
    else if (info.conducting) nextState = "conducting";
    else if (info.running) nextState = "thinking";
    else if (now < happyUntil) nextState = "happy";
    else if (typingScope === scope && now < typingUntil) nextState = "typing";
    else if (now - lastActivityAt > 75000) nextState = "sleeping";

    if (perch.dataset.state !== nextState || pet.el.dataset.render !== "sprite" || petLocale !== lastLocale) {
      pet.update({ state: nextState, locale: lastLocale });
      perch.dataset.state = nextState;
      petLocale = lastLocale;
    }

    const composer = blocked ? null : findVisibleComposer(scope);
    if (!composer) {
      perch.setAttribute("data-hidden", "true");
    } else {
      perch.setAttribute("data-hidden", "false");
      const r = composer.rect;
      const perchW = perch.offsetWidth || 96;
      const perchH = perch.offsetHeight || 44;
      const left = Math.min(Math.max(12, r.right - perchW - 133), window.innerWidth - perchW - 12);
      const top = Math.max(8, r.top - perchH + 4);
      perch.style.setProperty("--cs-perch-x", `${Math.round(left)}px`);
      perch.style.setProperty("--cs-perch-y", `${Math.round(top)}px`);
    }
  }

  function applyVisuals() {
    syncDomMarks();
    applyPaletteVars();
    refreshVisuals();
  }

  function refreshVisuals() {
    const blocked = isOverlayBlockingChat();
    syncNavigatorRail(blocked);
    updatePetPlacementAndState(blocked);
  }

  function scheduleRefresh(event) {
    if (event?.type !== "scroll" && event?.type !== "resize") turnsDirty = true;
    if (rafId !== null || api.signal.aborted || doc.hidden) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (api.signal.aborted || doc.hidden) return;
      applyPaletteVars();
      refreshVisuals();
    });
  }

  const onInputOrKey = (ev) => {
    lastActivityAt = Date.now();
    // Alt+ArrowUp / Alt+ArrowDown jumps between user turns cleanly
    if (ev.type === "keydown" && ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && cachedTurns.length > 0 && settings.navigatorRail) {
      if (ev.key === "ArrowUp") {
        ev.preventDefault();
        scrollToTurn(activeTurnIndex - 1);
        return;
      }
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        scrollToTurn(activeTurnIndex + 1);
        return;
      }
    }
    const target = ev.target;
    if (
      target instanceof Element &&
      (target.matches("textarea, input, [contenteditable='true']") || target.closest("[data-codex-composer], [data-composer-input], [data-composer-card]"))
    ) {
      typingScope = target.closest(splitPane) ?? doc;
      typingUntil = Date.now() + 1800;
      scheduleRefresh();
    }
  };

  doc.addEventListener("input", onInputOrKey, true);
  doc.addEventListener("visibilitychange", scheduleRefresh);
  window.addEventListener("popstate", scheduleRefresh);
  window.addEventListener("hashchange", scheduleRefresh);
  doc.addEventListener("keydown", onInputOrKey, true);
  window.addEventListener("resize", scheduleRefresh, { passive: true });
  doc.addEventListener("scroll", scheduleRefresh, { capture: true, passive: true });

  const observer = new MutationObserver((records) => {
    if (!doc.hidden && records.some(({ target, type }) =>
      !overlayRoot.contains(target) && !styleEl.contains(target) &&
      (type !== "characterData" || target.parentElement?.closest('[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]'))
    )) scheduleRefresh();
  });
  if (doc.body) {
    observer.observe(doc.body, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-chat-turn", "data-chat-flow-kind", "data-split-focused", "data-split-session", "data-theme", "data-ds-dark-theme", "class", "data-chat-running", "data-approval-key", "data-question-key", "aria-expanded", "aria-hidden", "aria-modal", "hidden"],
    });
  }
  const tickInterval = setInterval(() => {
    if (!api.signal.aborted && !doc.hidden) updatePetPlacementAndState(isOverlayBlockingChat());
  }, 600);

  api.track(() => {
    doc.removeEventListener("input", onInputOrKey, true);
    doc.removeEventListener("keydown", onInputOrKey, true);
    doc.removeEventListener("visibilitychange", scheduleRefresh);
    window.removeEventListener("popstate", scheduleRefresh);
    window.removeEventListener("hashchange", scheduleRefresh);
    window.removeEventListener("resize", scheduleRefresh);
    doc.removeEventListener("scroll", scheduleRefresh, { capture: true });
    observer.disconnect();
    clearInterval(tickInterval);
    if (rafId !== null) cancelAnimationFrame(rafId);
    pet.destroy();
    activeMarks.clear();
  });

  if (typeof api.storage?.get === "function") {
    api.storage.get().then((stored) => {
      if (api.signal.aborted) return;
      settings = normalizeSettings(stored);
      applyVisuals();
    }).catch(() => applyVisuals());
  } else {
    applyVisuals();
  }

  if (typeof api.storage?.onChange === "function") {
    const unsub = api.storage.onChange((next) => {
      if (api.signal.aborted) return;
      settings = normalizeSettings(next);
      applyVisuals();
    });
    if (typeof unsub === "function") api.track(unsub);
  }

  return {
    refresh: scheduleRefresh,
    setExternalState(patch) {
      if (patch?.typing) {
        typingScope = activeScope;
        typingUntil = Date.now() + 1800;
      }
      scheduleRefresh();
    },
  };
}
