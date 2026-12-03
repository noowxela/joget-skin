/**
 * Joget Skin — browser namespace shim (loaded first in every content script list and the popup).
 *
 * The code is written against Firefox's promise-based `browser.*`. Chrome (MV3) only exposes
 * `chrome.*`, but its storage / runtime / tabs / management calls also return promises when
 * no callback is passed, so aliasing is enough for what this extension uses.
 * In Firefox `browser` already exists and this file does nothing.
 */
(function () {
  if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") {
    globalThis.browser = globalThis.chrome;
  }
  // true only in the Chrome build (its manifest has no gecko settings)
  if (typeof globalThis.JogetSkinIsChrome === "undefined") {
    let chromeBuild = false;
    try {
      chromeBuild = !(globalThis.browser.runtime.getManifest().browser_specific_settings || {}).gecko;
    } catch (e) {
      chromeBuild = false;
    }
    globalThis.JogetSkinIsChrome = chromeBuild;
  }
})();
