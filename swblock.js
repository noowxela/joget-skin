/**
 * Joget Skin — block Joget's PWA service workers in this browser, content side.
 * Storage "jogetSkinBlockSw" (default false), set from the popup. Independent of the skin toggle.
 * When on, injects swblock-page.js once as <script src> (web_accessible_resources), the same way
 * lanereorder.js does: the page script stops Joget from registering service workers and removes
 * the ones (and their Cache Storage) that are already there. See docs/22-sw-block.md.
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinSwBlockLoaded) {
    return;
  }
  window.__jskinSwBlockLoaded = true;

  const KEY = "jogetSkinBlockSw";
  let injected = false;

  function inject() {
    if (injected) {
      return;
    }
    injected = true;
    const s = document.createElement("script");
    s.src = browser.runtime.getURL("swblock-page.js");
    s.onload = () => s.remove();
    (document.head || document.documentElement).append(s);
  }

  browser.storage.local.get({ [KEY]: false }).then((r) => {
    if (r[KEY] === true) {
      inject();
    }
  });

  // Turning it on applies to the open page right away; turning it off takes effect on the next load.
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes[KEY] && changes[KEY].newValue === true) {
      inject();
    }
  });
})();
