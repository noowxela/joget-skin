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
  window.__jskinSaveChimePageLoaded = true;

  // Checked at save time, not at load: Joget switches from App Composer (/builders) into a
  // builder without reloading, and Process Builder's URL is .../process/builder (no id).
  const BUILDER_RE = /\/web\/console\/app\/[^/]+\/[^/]+\/[^/]+\/builder(?:\/|$)/;
  const onBuilder = () => BUILDER_RE.test(location.pathname);

  const EVENT = "jskin:save-result";
  const send = (result) => {
    if (onBuilder()) {
      document.dispatchEvent(new CustomEvent(EVENT, { detail: result }));
    }
  };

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
    // no time limit: after SPA navigation from App Composer, CustomBuilder appears later
  }
})();
