/**
 * Joget Skin — participant lane reorder, content side (unreleased).
 * Injects lanereorder-page.js once as <script src> (web_accessible_resources), the same way
 * pcopy-content.js does, so the page script can call Joget's ProcessBuilder directly.
 * The page script does nothing outside the Process Builder and while <html> lacks "joget-skin".
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinLaneReorderLoaded) {
    return;
  }
  window.__jskinLaneReorderLoaded = true;

  const s = document.createElement("script");
  s.src = browser.runtime.getURL("lanereorder-page.js");
  s.onload = () => s.remove();
  (document.head || document.documentElement).append(s);
})();
