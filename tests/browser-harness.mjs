import { activate } from "../web/index.mjs";
import { createAnimatedPet } from "../shared/pet.mjs";

export async function runBrowserHarness() {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../web/style.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.onload = resolve;
    stylesheet.onerror = () => reject(new Error("Combined Web stylesheet failed to load"));
  });
  document.head.append(stylesheet);
  document.head.insertAdjacentHTML("beforeend", `
    <style>
      body { margin: 0; padding: 32px; background: #f5f5f4; color: #191919; font-family: "Segoe UI", sans-serif; }
      main { max-width: 900px; margin: auto; display: grid; gap: 24px; }
      #sidebar { display: flex; align-items: center; gap: 12px; padding: 20px; background: white; border: 1px solid #dedede; }
      .test_logoRow { display: flex; align-items: center; gap: 12px; width: 100%; }
      .test_toggle { margin-left: 0; }
      #new-session { display: flex; align-items: center; gap: 8px; border: 0; background: transparent; cursor: pointer; }
      #floating-open { width: 36px; height: 36px; padding: 0; display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(#333, #111); }
      #phone-frame { position: relative; width: 390px; height: 72px; overflow: hidden; background: white; border: 1px solid #dedede; }
      #phone-backdrop { position: absolute; inset: 0; z-index: 40; background: rgba(0, 0, 0, 0.35); opacity: 0; pointer-events: none; }
      #phone-drawer { position: absolute; top: 0; bottom: 0; left: 0; width: 280px; z-index: 41; background: white; border-right: 1px solid #dedede; transform: translateX(-280px); visibility: hidden; }
      #phone-drawer-sidebar { display: flex; align-items: center; justify-content: space-between; padding: 12px; }
      #phone-leading { position: absolute; top: 8px; left: 12px; z-index: 15; }
      #hero { min-height: 220px; display: grid; place-items: center; background: white; border: 1px solid #dedede; }
      #composer { width: min(100%, 680px); height: 48px; margin-inline: auto; }
      #status { margin: 0; font: 14px Consolas, monospace; white-space: pre-wrap; }
      svg { display: block; }
    </style>
  `);
  document.body.innerHTML = `
    <main>
      <h1>Claude Style --</h1>
      <div id="sidebar" data-cx-region="sidebar">
        <div class="test_logoRow">
        <span id="expanded-brand">
          <button id="new-session" type="button" aria-label="新建会话">
            <span class="test_brandMark"><svg data-codexhost-mark="otter" width="24" height="24" viewBox="0 0 24 24" aria-label="CodexHost"><circle cx="12" cy="12" r="10"></circle></svg></span>
            <svg data-codexhost-wordmark="codexhost" width="127" height="22" viewBox="0 0 102 17" aria-label="CodexHost"><text x="0" y="16">CodexHost</text></svg>
          </button>
        </span>
        <button id="toggle" class="test_toggle" type="button" aria-label="收起侧边栏" aria-keyshortcuts="Control+Alt+B">
          <svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12"></rect></svg>
        </button>
        </div>
      </div>
      <div id="phone-frame" data-phone data-sidebar-collapsed data-sidebar-hidden>
        <div id="phone-backdrop"></div>
        <div id="phone-drawer" data-phone-drawer>
          <div id="phone-drawer-sidebar" data-cx-region="sidebar">
            <svg id="phone-drawer-mark" data-codexhost-mark="otter" width="24" height="24" viewBox="0 0 24 24" aria-label="CodexHost"><circle cx="12" cy="12" r="10"></circle></svg>
            <button id="phone-drawer-toggle" class="test_toggle" type="button" aria-label="收起侧边栏">
              <svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12"></rect></svg>
            </button>
          </div>
        </div>
        <div id="phone-leading" data-shell-leading>
          <button id="floating-open" class="test_sidebarButton" type="button" aria-label="打开侧边栏">
            <svg class="test_sidebarIcon" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12"></rect></svg>
          </button>
        </div>
      </div>
      <div id="hero">
        <svg data-codexhost-mark="otter" width="34" height="34" viewBox="0 0 24 24" aria-label="CodexHost"><circle cx="12" cy="12" r="10"></circle></svg>
        <span class="titleGroup"><span>你好，开始新对话</span></span>
      </div>
      <div data-chat-turn data-chat-flow-kind="user">Example turn</div>
      <button id="settings" aria-label="Settings" aria-haspopup="dialog" aria-expanded="false">Settings</button>
      <div id="composer" data-composer-card></div>
      <p id="status" data-test-status="running">Running…</p>
    </main>
  `;

  const status = document.querySelector("#status");
  const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const click = (element) => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  const sidebar = document.querySelector("#sidebar");
  const sidebarMark = document.querySelector(".test_brandMark [data-codexhost-mark]");
  const wordmark = document.querySelector("#sidebar [data-codexhost-wordmark]");
  const heroMark = document.querySelector("#hero [data-codexhost-mark]");
  const panelIcon = document.querySelector("#toggle > svg");
  const expandedBrand = document.querySelector("#expanded-brand");
  const newSession = document.querySelector("#new-session");
  const toggle = document.querySelector("#toggle");
  let toggleClicks = 0;
  let newSessionClicks = 0;

  toggle.addEventListener("click", () => {
    toggleClicks += 1;
    const collapsed = toggle.getAttribute("aria-label") === "收起侧边栏";
    toggle.setAttribute("aria-label", collapsed ? "打开侧边栏" : "收起侧边栏");
    sidebar.classList.toggle("test_collapsed", collapsed);
    expandedBrand.hidden = collapsed;
  });
  newSession.addEventListener("click", () => { newSessionClicks += 1; });

  const extractDataSvgUrl = (bgValue, label) => {
    assert(!bgValue.includes(".png"), `${label} still uses PNG background`);
    const match = bgValue.match(/^url\(["']?(data:image\/svg\+xml,.+?)["']?\)$/);
    assert(Boolean(match), `${label} missing data:image/svg+xml background (${bgValue})`);
    return match[1];
  };

  const verifyRenderedSvgBackground = async (element, expectedKind, label) => {
    const bgValue = getComputedStyle(element).backgroundImage;
    const dataUrl = extractDataSvgUrl(bgValue, label);
    const decodedSvg = decodeURIComponent(dataUrl.slice("data:image/svg+xml,".length));
    assert(decodedSvg.startsWith("<svg ") && decodedSvg.includes('xmlns="http://www.w3.org/2000/svg"'), `${label} SVG payload invalid`);

    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error(`${label} data URI failed to load as Image`));
      img.src = dataUrl;
    });
    if (typeof img.decode === "function") {
      await img.decode();
    }
    const expectedWidth = expectedKind === "wordmark" ? 82 : 24;
    assert(img.naturalWidth === expectedWidth && img.naturalHeight === 24, `${label} unexpected intrinsic size ${img.naturalWidth}x${img.naturalHeight}`);

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let opaquePixels = 0;
    let matchedBrandColor = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 128) {
        opaquePixels += 1;
        if (expectedKind === "mark" && Math.abs(data[i] - 217) <= 3 && Math.abs(data[i + 1] - 119) <= 3 && Math.abs(data[i + 2] - 87) <= 3) {
          matchedBrandColor = true;
        }
        if (expectedKind === "wordmark" && data[i] <= 30 && data[i + 1] <= 30 && data[i + 2] <= 30) {
          matchedBrandColor = true;
        }
      }
    }
    assert(opaquePixels > 20, `${label} rendered blank canvas (${opaquePixels} opaque pixels)`);
    assert(matchedBrandColor, `${label} rendered unexpected brand fill color`);
  };

  const controller = new AbortController();
  const cleanups = [];
  const marks = new Set();
  const html = document.documentElement;
  const markName = (name) => `data-cx-ext-claude-style-plus-plus-${name}`;
  let updateSettings;
  const deactivate = () => {
    controller.abort();
    cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
    for (const name of marks) html.removeAttribute(name);
    marks.clear();
  };

  try {
    await loaded;
    await activate({
      signal: controller.signal,
      track: (cleanup) => cleanups.push(cleanup),
      dom: {
        mount(target) {
          const container = target.appendChild(document.createElement("div"));
          return { container, dispose: () => container.remove() };
        },
        mark(target, key) {
          const name = markName(key);
          marks.add(name);
          target.setAttribute(name, "");
        },
        unmark(target, key) {
          const name = markName(key);
          marks.delete(name);
          target.removeAttribute(name);
        },
      },
      storage: {
        get: async () => ({}),
        onChange(listener) { updateSettings = listener; },
      },
    });
    await settle();
    const accent = () => getComputedStyle(document.body).getPropertyValue("--dsw-alias-brand-primary").trim().toLowerCase();
    assert(accent() === "#d97757", "Default editorial palette did not apply under the derivative ID");
    const backgrounds = () => ["--dsw-alias-bg-base", "--dsw-alias-markdown-code-block"].map((token) =>
      getComputedStyle(document.body).getPropertyValue(token).trim()).join("|");
    const presetBackgrounds = backgrounds();
    assert((await document.fonts.load('14px "ClaudeStyle Inter"')).length > 0, "Bundled Inter did not load");
    const perch = document.querySelector(".cs-pet-perch");
    assert(perch?.dataset.hidden === "false", "Default pet is not visible above the composer");
    assert(perch.querySelector(".cs-pet-root")?.dataset.render === "sprite", "Default pet did not use its pixel sprite");
    const right = document.querySelector("#composer").getBoundingClientRect().right;
    const targetRight = () => Number.parseFloat(perch.style.getPropertyValue("--cs-perch-x")) + perch.offsetWidth;
    const correctlyPlaced = () => Math.abs(right - targetRight() - 133) < 2;
    const placementDeadline = performance.now() + 1000;
    while (!correctlyPlaced() && performance.now() < placementDeadline) await settle();
    assert(correctlyPlaced(), "Local left-shifted pet perch was lost");
    const composer = document.querySelector("#composer");
    const split = document.createElement("div");
    split.style.cssText = "display:flex;gap:10px";
    composer.before(split);
    const panes = [true, false].map((focused) => {
      const pane = document.createElement("div");
      pane.dataset.splitPane = "true";
      pane.dataset.splitFocused = String(focused);
      pane.style.flex = "1";
      split.append(pane);
      return pane;
    });
    const second = composer.cloneNode();
    second.removeAttribute("id");
    second.style.height = "48px";
    panes[0].append(composer);
    panes[1].append(second);
    const busy = document.createElement("div");
    busy.dataset.chatRunning = "true";
    panes[0].append(busy);
    for (const i of [0, 1, 0, 1]) {
      panes.forEach((pane, j) => { pane.dataset.splitFocused = String(i === j); });
      await settle();
      const card = panes[i].firstElementChild.getBoundingClientRect();
      assert(Math.abs(card.right - targetRight() - 133) < 2, "Pet did not follow focused split");
      assert(perch.dataset.state === (i === 0 ? "thinking" : "idle"), "Running state leaked across splits");
      if (i === 1) {
        second.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        assert(perch.dataset.state === "typing", "Background run masked typing in focused split");
      }
    }
    panes[1].dataset.splitSession = "replacement";
    await settle();
    assert(perch.dataset.state === "idle", "Reused pane inherited typing from its previous conversation");
    second.remove();
    await settle();
    assert(perch.dataset.hidden === "true", "Pet fell back to an inactive split");
    split.replaceWith(composer);
    await settle();
    assert(perch.dataset.hidden === "false" && correctlyPlaced(), "Single-pane perch was not restored");

    let available = false;
    const recovering = createAnimatedPet({ resolveAssetUrl: path =>
      available ? new URL(`../${path}`, import.meta.url).href : null });
    document.body.append(recovering.el);
    try {
      await settle();
      assert(!recovering.el.querySelector("svg") && getComputedStyle(recovering.el).visibility === "hidden",
        "Unavailable assets displayed a substitute pet");
      available = true;
      recovering.update({});
      await settle();
      assert(recovering.el.dataset.render === "sprite", "Pixel pet did not recover after assets became available");
    } finally {
      recovering.destroy();
      recovering.el.remove();
    }
    const rail = document.querySelector(".cs-nav-rail");
    assert(getComputedStyle(rail).display === "flex", "The turn outline is missing before Settings opens");
    const prompt = document.querySelector('[data-chat-flow-kind="user"]');
    prompt.firstChild.data = "Edited prompt";
    await settle();
    assert(rail.querySelector(".cs-nav-text").textContent === "Edited prompt", "Outline kept stale prompt text");
    const more = prompt.cloneNode(true);
    more.textContent = "Next prompt";
    prompt.after(more);
    await settle();
    assert(rail.querySelectorAll(".cs-nav-tick").length === 2, "Added turn missing from outline");
    more.remove();
    await settle();
    assert(rail.querySelectorAll(".cs-nav-tick").length === 1, "Removed turn remained in outline");
    const settingsButton = document.querySelector("#settings");
    settingsButton.ariaExpanded = "true";
    await settle();
    assert(perch.dataset.hidden === "true", "Opening Settings did not hide the pet");
    assert(getComputedStyle(rail).display === "none", "Opening Settings did not hide the turn outline");
    settingsButton.ariaExpanded = "false";
    const consoleRoot = document.body.appendChild(document.createElement("div"));
    consoleRoot.className = "console-root";
    await settle();
    assert(perch.dataset.hidden === "true", "Settings console must hide the pet without the native toggle");
    assert(getComputedStyle(rail).display === "none", "Settings console must also hide the turn outline");
    consoleRoot.remove();
    const modal = document.body.appendChild(document.createElement("div"));
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.style.cssText = "position:fixed;inset:24px;background:white";
    await settle();
    assert(perch.dataset.hidden === "true" && getComputedStyle(rail).display === "none", "A visible modal did not suppress pet and outline");
    modal.remove();
    updateSettings({ mascot: "off", mascotStyle: "vector", customAccent: "#2563eb", turnStats: true,
      customLightBg: "#13579B", customDarkBg: "#2468AC", customCodeBg: "#ABCDEF" });
    await settle();
    assert(perch.dataset.hidden === "false", "Closing Settings did not restore the pet");
    assert(getComputedStyle(rail).display === "flex", "Closing Settings did not restore the turn outline");
    assert(accent() === "#d97757", "A legacy override replaced the preset accent");
    assert(backgrounds() === presetBackgrounds, "Legacy color overrides changed the preset backgrounds");
    assert(perch.querySelector(".cs-pet-root")?.dataset.render === "sprite", "Legacy pet settings changed the pixel crab");
    assert(!perch.querySelector(".cs-pet-actions"), "An old setting restored the removed capsule");
    assert(getComputedStyle(sidebarMark).display === "none", "Separate icon beside the wordmark is still visible");
    await verifyRenderedSvgBackground(heroMark, "mark", "Hero mark");
    await verifyRenderedSvgBackground(wordmark, "wordmark", "Wordmark");
    assert(getComputedStyle(wordmark).backgroundPosition.startsWith("left") || getComputedStyle(wordmark).backgroundPosition.startsWith("0%"), "Wordmark is not left aligned");
    await verifyRenderedSvgBackground(panelIcon, "mark", "Expanded desktop toggle");
    assert(getComputedStyle(panelIcon.firstElementChild).visibility === "hidden", "Expanded desktop toggle still shows the native glyph");
    const phoneFrame = document.querySelector("#phone-frame");
    const phoneBackdrop = document.querySelector("#phone-backdrop");
    const phoneDrawer = document.querySelector("#phone-drawer");
    const phoneDrawerMark = document.querySelector("#phone-drawer-mark");
    const phoneDrawerPanelIcon = document.querySelector("#phone-drawer-toggle > svg");
    const phoneLeading = document.querySelector("#phone-leading");
    const floatingButton = document.querySelector("#floating-open");
    const floatingSvg = document.querySelector("#floating-open > svg");
    const floatingChild = floatingSvg.firstElementChild;

    await verifyRenderedSvgBackground(floatingSvg, "mark", "Phone floating icon");
    const expectedMarkDataUrl = extractDataSvgUrl(getComputedStyle(floatingSvg).backgroundImage, "Phone floating icon baseline");
    assert(getComputedStyle(floatingChild).visibility === "hidden", "Phone floating icon native child was not hidden");
    assert(getComputedStyle(floatingButton).backgroundImage.includes("linear-gradient"), "Floating button background was overwritten");
    assert(getComputedStyle(phoneDrawerMark).display === "none", "Separate phone drawer mark is still visible");
    await verifyRenderedSvgBackground(phoneDrawerPanelIcon, "mark", "Phone drawer close toggle");

    const nodeIds = new WeakMap([[floatingButton, 1], [floatingSvg, 2], [floatingChild, 3]]);
    let leadingChildMutations = 0;
    const leadingObserver = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "childList") leadingChildMutations += 1;
      }
    });
    leadingObserver.observe(phoneLeading, { childList: true, subtree: true });

    const samplePhoneTransition = (mode) => new Promise((resolve, reject) => {
      const durationMs = 600;
      const settleAtMs = 440;
      const drawerWidth = 280;
      const stats = {
        mode,
        totalFrames: 0,
        visibleFrames: 0,
        exposedWithoutSidebarHiddenFrames: 0,
        occludedFrames: 0,
        settledFrames: 0,
        elapsedMs: 0,
      };

      if (mode === "open") {
        phoneFrame.removeAttribute("data-sidebar-hidden");
        phoneFrame.removeAttribute("data-sidebar-collapsed");
        phoneFrame.dataset.animating = "";
        phoneDrawer.dataset.open = "";
        phoneDrawer.style.visibility = "visible";
        phoneDrawer.style.transform = `translateX(${-drawerWidth}px)`;
        phoneBackdrop.style.opacity = "0";
      } else {
        phoneFrame.dataset.sidebarCollapsed = "";
        phoneFrame.dataset.animating = "";
      }

      const start = performance.now();
      const step = (now) => {
        try {
          const elapsed = now - start;
          stats.elapsedMs = elapsed;
          stats.totalFrames += 1;

          if (mode === "open") {
            if (elapsed < 220) {
              const p = elapsed / 220;
              const x = -drawerWidth + 24 * p;
              phoneDrawer.style.transform = `translateX(${x.toFixed(2)}px)`;
              phoneBackdrop.style.opacity = (0.2 * p).toFixed(3);
            } else if (elapsed < settleAtMs) {
              const p = (elapsed - 220) / (settleAtMs - 220);
              const eased = 1 - Math.pow(1 - p, 2);
              const x = -256 + 256 * eased;
              phoneDrawer.style.transform = `translateX(${x.toFixed(2)}px)`;
              phoneBackdrop.style.opacity = (0.2 + 0.8 * eased).toFixed(3);
            } else {
              phoneDrawer.style.transform = "translateX(0px)";
              phoneBackdrop.style.opacity = "1";
              phoneFrame.removeAttribute("data-animating");
              stats.settledFrames += 1;
            }
          } else {
            if (elapsed < 170) {
              const p = elapsed / 170;
              const x = -256 * p;
              phoneDrawer.style.transform = `translateX(${x.toFixed(2)}px)`;
              phoneBackdrop.style.opacity = (1 - 0.8 * p).toFixed(3);
            } else if (elapsed < settleAtMs) {
              const p = (elapsed - 170) / (settleAtMs - 170);
              const x = -256 - 24 * p;
              phoneDrawer.style.transform = `translateX(${x.toFixed(2)}px)`;
              phoneBackdrop.style.opacity = (0.2 * (1 - p)).toFixed(3);
            } else {
              phoneDrawer.style.transform = `translateX(${-drawerWidth}px)`;
              phoneDrawer.style.visibility = "hidden";
              phoneDrawer.removeAttribute("data-open");
              phoneFrame.removeAttribute("data-animating");
              phoneFrame.dataset.sidebarHidden = "";
              phoneBackdrop.style.opacity = "0";
              stats.settledFrames += 1;
            }
          }

          const currentBtn = phoneLeading.querySelector("button");
          const currentSvg = phoneLeading.querySelector("button > svg");
          const currentChild = currentSvg?.firstElementChild;
          assert(
            leadingChildMutations === 0 &&
            nodeIds.get(currentBtn) === 1 &&
            nodeIds.get(currentSvg) === 2 &&
            nodeIds.get(currentChild) === 3,
            `Phone floating SVG node was replaced during ${mode} transition`
          );

          const svgRect = currentSvg.getBoundingClientRect();
          const drawerRect = phoneDrawer.getBoundingClientRect();
          const drawerVisible = getComputedStyle(phoneDrawer).visibility !== "hidden";
          assert(svgRect.width > 0 && svgRect.height > 0, `Phone floating SVG collapsed during ${mode}`);

          const isVisible = !drawerVisible || drawerRect.right < svgRect.right;
          if (isVisible) {
            stats.visibleFrames += 1;
            if (!phoneFrame.hasAttribute("data-sidebar-hidden")) {
              stats.exposedWithoutSidebarHiddenFrames += 1;
            }
            const frameDataUrl = extractDataSvgUrl(
              getComputedStyle(currentSvg).backgroundImage,
              `Phone floating icon (${mode} visible frame #${stats.totalFrames}, t=${elapsed.toFixed(1)}ms)`
            );
            assert(frameDataUrl === expectedMarkDataUrl, `Phone floating icon data URI changed during ${mode}`);
            assert(
              getComputedStyle(currentChild).visibility === "hidden",
              `Phone floating native glyph flashed visible during ${mode} at t=${elapsed.toFixed(1)}ms`
            );
            assert(
              getComputedStyle(currentBtn).backgroundImage.includes("linear-gradient"),
              `Phone floating button chrome changed during ${mode}`
            );
          } else {
            stats.occludedFrames += 1;
          }

          if (elapsed < durationMs) {
            requestAnimationFrame(step);
          } else {
            resolve(stats);
          }
        } catch (err) {
          reject(err);
        }
      };
      requestAnimationFrame(step);
    });

    const openStats = await samplePhoneTransition("open");
    assert(openStats.elapsedMs >= 600, `Open transition window shorter than 600ms (${openStats.elapsedMs.toFixed(1)}ms)`);
    assert(
      openStats.exposedWithoutSidebarHiddenFrames >= 3,
      `Open transition sampled too few exposed frames without data-sidebar-hidden (${openStats.exposedWithoutSidebarHiddenFrames})`
    );
    assert(openStats.occludedFrames >= 2 && openStats.settledFrames >= 2, `Open transition missed occluded/settled states (${JSON.stringify(openStats)})`);
    assert(
      getComputedStyle(phoneDrawerPanelIcon).backgroundImage !== "none" &&
      getComputedStyle(phoneDrawerPanelIcon.firstElementChild).visibility === "hidden",
      "Open phone drawer should show only the Claude spark on the close toggle"
    );

    const closeStats = await samplePhoneTransition("close");
    assert(closeStats.elapsedMs >= 600, `Close transition window shorter than 600ms (${closeStats.elapsedMs.toFixed(1)}ms)`);
    assert(
      closeStats.exposedWithoutSidebarHiddenFrames >= 3,
      `Close transition sampled too few exposed frames without data-sidebar-hidden (${closeStats.exposedWithoutSidebarHiddenFrames})`
    );
    assert(closeStats.occludedFrames >= 2 && closeStats.settledFrames >= 2, `Close transition missed occluded/settled states (${JSON.stringify(closeStats)})`);
    const floatRect = floatingButton.getBoundingClientRect();
    const floatHit = document.elementFromPoint(floatRect.x + floatRect.width / 2, floatRect.y + floatRect.height / 2);
    let floatClicks = 0;
    floatingButton.addEventListener("click", () => { floatClicks += 1; });
    assert(floatHit?.closest("button") === floatingButton, "The settled floating button is not the hit target");
    click(floatHit);
    assert(floatClicks === 1, "The native floating button did not receive the click");
    assert(phoneFrame.hasAttribute("data-sidebar-hidden") && !phoneDrawer.hasAttribute("data-open"), "Close transition did not converge to hidden drawer state");
    leadingObserver.disconnect();

    phoneFrame.removeAttribute("data-phone");
    await settle();
    assert(
      extractDataSvgUrl(getComputedStyle(floatingSvg).backgroundImage, "Narrow non-phone sidebar-hidden icon") === expectedMarkDataUrl &&
      getComputedStyle(floatingChild).visibility === "hidden",
      "Narrow non-phone [data-sidebar-hidden] compatibility broke"
    );
    phoneFrame.removeAttribute("data-sidebar-hidden");
    await settle();
    assert(
      getComputedStyle(floatingSvg).backgroundImage === "none" &&
      getComputedStyle(floatingChild).visibility === "visible",
      "Negative control failed: unbranded state was not restored when neither data-phone nor data-sidebar-hidden matched"
    );
    phoneFrame.dataset.phone = "";
    phoneFrame.dataset.sidebarHidden = "";
    await settle();

    click(wordmark);
    assert(toggleClicks === 0 && newSessionClicks === 1, "Expanded Claude brand no longer creates a new session");

    click(toggle);
    assert(toggleClicks === 1, "Native collapse button did not run");
    assert(getComputedStyle(toggle).backgroundImage === "none", "Collapsed button background was overwritten");
    await verifyRenderedSvgBackground(panelIcon, "mark", "Collapsed panelIcon");
    assert(getComputedStyle(panelIcon.firstElementChild).visibility === "hidden", "Collapsed panelIcon children were not hidden");

    click(panelIcon);
    assert(toggleClicks === 2 && newSessionClicks === 1, "Collapsed Claude mark did not use the native open action exactly once");
    click(wordmark);
    assert(toggleClicks === 2 && newSessionClicks === 2, "Expanded brand new-session action was not restored");
    click(heroMark);
    assert(toggleClicks === 2 && newSessionClicks === 2, "Hero mark should not invoke sidebar actions");

    document.body.dataset.dsDarkTheme = "";
    await settle();
    assert(getComputedStyle(wordmark).filter !== "none", "Dark-theme wordmark styling missing");
    assert(getComputedStyle(panelIcon).filter === "none", "Dark-theme should not invert the orange spark");
    document.body.removeAttribute("data-ds-dark-theme");

    deactivate();
    assert(!perch.isConnected && accent() === "", "Deactivation did not remove theme and pet effects");
    stylesheet.remove();
    await settle();
    assert(getComputedStyle(sidebarMark).display !== "none", "Disabling CSS did not restore the separate mark");
    assert(getComputedStyle(panelIcon).backgroundImage === "none" && getComputedStyle(panelIcon.firstElementChild).visibility === "visible", "Disabling CSS did not restore the native button glyph");
    document.head.append(stylesheet);
    await settle();

    status.dataset.testStatus = "passed";
    status.dataset.openStats = JSON.stringify(openStats);
    status.dataset.closeStats = JSON.stringify(closeStats);
    status.textContent = `PASS: theme/settings/font/pet and cleanup; decoded SVGs, dark mode, native actions, and phone drawer (open exposed=${openStats.exposedWithoutSidebarHiddenFrames}/${openStats.totalFrames}, close exposed=${closeStats.exposedWithoutSidebarHiddenFrames}/${closeStats.totalFrames})`;
  } catch (error) {
    status.dataset.testStatus = "failed";
    status.textContent = `FAIL: ${error.message}`;
    throw error;
  } finally {
    deactivate();
  }
}
