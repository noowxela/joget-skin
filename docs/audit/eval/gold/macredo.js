/**
 * Joget Skin — ⌘⇧Z redo on macOS (T2 reference solution, eval only).
 * Joget binds redo as "ctrl+shift+z" with jQuery.hotkeys on the page and on the canvas iframe
 * (builder/builder.js:981-1041). jquery.hotkeys.js:169-170 appends ⌘ as "ctrl+" after "shift+", so
 * ⌘⇧Z becomes "shift+ctrl+z" and never matches. We press Joget's own #redo-btn instead, which keeps
 * its visible / disabled checks. Content scripts do not run in the iframe, so we listen on it from here.
 */
(function () {
  "use strict";
  if (window.__jskinMacRedo) {
    return;
  }
  window.__jskinMacRedo = true;

  const skinOn = () => document.documentElement.classList.contains("joget-skin");

  function onKey(e) {
    if (!skinOn() || e.code !== "KeyZ" || !e.metaKey || !e.shiftKey || e.ctrlKey || e.altKey) {
      return;
    }
    const btn = document.getElementById("redo-btn");
    if (!btn) {
      return;
    }
    e.preventDefault();
    btn.click();
  }

  const listened = new WeakSet();
  function listen(doc) {
    if (doc && !listened.has(doc)) {
      listened.add(doc);
      doc.addEventListener("keydown", onKey, true);
    }
  }
  function frames() {
    for (const f of document.querySelectorAll("#builder_canvas iframe")) {
      try {
        listen(f.contentDocument);
      } catch (err) {
        /* cross-origin: ignore */
      }
      if (!f.__jskinMacRedo) {
        f.__jskinMacRedo = true;
        f.addEventListener("load", frames);
      }
    }
  }

  listen(document);
  frames();
  new MutationObserver(frames).observe(document.body, { childList: true, subtree: true });
})();
