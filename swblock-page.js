/**
 * Joget Skin — block Joget's PWA service workers, page side (injected by swblock.js only when
 * the option is on). Runs in the page world so it can replace navigator.serviceWorker.register
 * before Joget's pwa.js calls it (PwaUtil.register runs after document ready).
 *
 *  1. ServiceWorkerContainer.prototype.register → rejected promise. pwa.js already handles a
 *     failed registration ("Unsuccessful registration with …").
 *  2. Unregister every service worker of this origin (basesw.js on /jw/ and each UI's
 *     …/serviceworker) and delete this origin's Cache Storage (jw-cache-7.0.0, <app>-<ui>-7.0.0).
 *     IndexedDB (offline form posts) is left alone.
 */
(function () {
  "use strict";

  if (window.__jskinSwBlockPage) {
    return;
  }
  window.__jskinSwBlockPage = true;

  const TAG = "[joget-skin] sw-block:";
  const proto = window.ServiceWorkerContainer && window.ServiceWorkerContainer.prototype;
  if (!proto || !navigator.serviceWorker) {
    return; // not a secure context: the browser has no service workers here anyway
  }

  Object.defineProperty(proto, "register", {
    configurable: true,
    writable: true,
    value: function (url) {
      console.debug(TAG, "blocked register", String(url));
      return Promise.reject(new DOMException("Blocked by Joget Skin (service worker block is on)", "SecurityError"));
    },
  });

  (async () => {
    let swCount = 0;
    let cacheCount = 0;
    try {
      for (const reg of await navigator.serviceWorker.getRegistrations()) {
        if (await reg.unregister()) {
          swCount++;
        }
      }
    } catch (e) {
      console.warn(TAG, "unregister failed", e);
    }
    try {
      if (window.caches) {
        for (const name of await caches.keys()) {
          if (await caches.delete(name)) {
            cacheCount++;
          }
        }
      }
    } catch (e) {
      console.warn(TAG, "cache delete failed", e);
    }
    if (swCount || cacheCount) {
      console.info(TAG, `removed ${swCount} service worker(s) and ${cacheCount} cache(s); reload to leave their control`);
    }
  })();
})();
