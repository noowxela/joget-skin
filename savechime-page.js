/**
 * Joget Skin — save chime, page-world half (Chrome build only).
 *
 * Firefox reaches the page's jQuery from savechime.js through window.wrappedJSObject.
 * Chrome has no such bridge, so the Chrome manifest runs this file in the MAIN world
 * ("world": "MAIN") on builder pages. It hooks jQuery ajaxSuccess / ajaxError for
 * CustomBuilder.saveUrl and tells savechime.js through a DOM event:
 *   document "jskin:save-result" with detail "ok" | "fail-server" | "fail-http"
 * Only strings cross the world boundary. No extension APIs are used here.
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinSaveChimePageLoaded) {
    return;
  }
  if (!/\/web\/console\/app\/[^/]+\/[^/]+\/[^/]+\/builder\//.test(location.pathname)) {
    return;
  }
  window.__jskinSaveChimePageLoaded = true;

  const EVENT = "jskin:save-result";
  const send = (result) => document.dispatchEvent(new CustomEvent(EVENT, { detail: result }));

  function hook() {
    const $ = window.jQuery;
    if (!$ || !window.CustomBuilder) {
      return false;
    }
    $(document).on("ajaxSuccess", (ev, xhr, settings, data) => {
      const saveUrl = window.CustomBuilder && window.CustomBuilder.saveUrl;
      if (!saveUrl || !settings || settings.url !== saveUrl) {
        return;
      }
      let ok = !!(data && data.success === true);
      if (!ok && xhr && typeof xhr.responseText === "string") {
        ok = /"success"\s*:\s*true/.test(xhr.responseText);
      }
      send(ok ? "ok" : "fail-server");
    });
    $(document).on("ajaxError", (ev, xhr, settings) => {
      if (settings && window.CustomBuilder && settings.url === window.CustomBuilder.saveUrl) {
        send("fail-http");
      }
    });
    document.documentElement.setAttribute("data-jskin-save-hook", "page");
    return true;
  }

  if (!hook()) {
    const retry = setInterval(() => {
      if (hook()) {
        clearInterval(retry);
      }
    }, 500);
    setTimeout(() => clearInterval(retry), 15000);
  }
})();
