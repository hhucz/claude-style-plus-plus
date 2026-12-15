// CH Web native extension entry (`web` capability).
import { startHostCompanion } from "../shared/host-engine.mjs";

export function detectWebHostState(scope, sessionRunning) {
  const has = selector => scope.matches?.(selector) || Boolean(scope.querySelector(selector));
  const running = sessionRunning ?? has(
    '[data-chat-running="true"], [data-chat-running=""], .dsh-turn-mark-busy, button[aria-label*="Stop"], button[aria-label*="停止"], button[aria-label*="中断"]'
  );
  const approval = has("[data-approval-key], [data-question-key]");
  const conducting = running && has('[data-subagent], [data-chat-flow-kind*="tool"], [data-chat-flow-kind*="subagent"]');
  const error = has('[data-chat-flow-kind="error"], [data-error-state="true"]');
  return { running, conducting, approval, error };
}

export async function activate(api) {
  const doc = document;
  const styleMount = api.dom.mount(doc.head || doc.body, "append");
  const overlayMount = api.dom.mount(doc.body, "append");

  const resolveAssetUrl = (relPath) => {
    if (typeof api?.assets?.url === "function") {
      try {
        return api.assets.url(relPath);
      } catch {
        // Fallback to module-relative URL below.
      }
    }
    try {
      return new URL(`../${relPath}`, import.meta.url).href;
    } catch {
      return null;
    }
  };

  startHostCompanion({
    api,
    resolveAssetUrl,
    mountStyleNode: (el) => {
      const host = styleMount?.container || doc.head || doc.body;
      host?.appendChild(el);
    },
    mountOverlayNode: (el) => {
      const host = overlayMount?.container || doc.body;
      host?.appendChild(el);
    },
    detectState: detectWebHostState,
  });

  api.track(() => {
    styleMount?.dispose?.();
    overlayMount?.dispose?.();
  });
}
