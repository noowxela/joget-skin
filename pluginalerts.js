/**
 * Joget Skin — hide / show Joget's plugin warning banners (v1.4.5).
 * Seen on App Composer /jw/web/console/app/{appId}/{ver}/builders:
 *   <div class="alert alert-warning error missingplugin">…</div>   (missing plugins)
 *   <div class="alert alert-warning error updateplugin">…</div>    (plugins to update)
 * Joget gives them no close button. Like canvasctl.js: hidden by default under html.joget-skin
 * (builder.css, only on pages that have #builderToolbar, so pages without the menu keep them),
 * shown again from the "Joget Skin ▾" menu, and a × on each banner hides them again.
 * State: localStorage.jogetSkinPluginAlerts ("1" shown / "0" or missing hidden).
 * The menu item only exists while at least one banner is on the page.
 * Active only while <html> has class "joget-skin".
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinPluginAlertsLoaded) {
    return;
  }
  window.__jskinPluginAlertsLoaded = true;

  const ROOT = document.documentElement;
  const SKIN_CLASS = "joget-skin";
  const ON_CLASS = "jskin-pa-on";
  const GROUP_ID = "jskin-pa-group";
  const BTN_ID = "jskin-pa-btn";
  const X_CLASS = "jskin-pa-x";
  const KEY = "jogetSkinPluginAlerts";
  const SEL = ".alert.missingplugin, .alert.updateplugin";

  const skinOn = () => ROOT.classList.contains(SKIN_CLASS);
  const isOn = () => localStorage.getItem(KEY) === "1";
  const setOn = (v) => localStorage.setItem(KEY, v ? "1" : "0");
  const alerts = () => [...document.querySelectorAll(SEL)].filter((a) => !a.closest("#jskin-tool-menu"));
  const toolbarAnchor = () => document.querySelector("#builderToolbar .advanced-tools-toogle");

  let busy = false;
  let scheduled = false;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) {
      e.className = cls;
    }
    if (text !== undefined) {
      e.textContent = text;
    }
    return e;
  }

  function removeX() {
    document.querySelectorAll("." + X_CLASS).forEach((x) => x.remove());
  }

  function ensureX(list) {
    for (const a of list) {
      if (a.querySelector(":scope > ." + X_CLASS)) {
        continue;
      }
      const x = el("button", X_CLASS, "×");
      x.type = "button";
      x.title = "隐藏插件提示";
      x.setAttribute("aria-label", "隐藏插件提示");
      x.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setOn(false);
        apply();
      });
      a.append(x);
    }
  }

  function label(n, show) {
    return show ? "插件提示（" + n + " 条） ✓ 已显示" : "插件提示（" + n + " 条，已隐藏）";
  }

  function apply() {
    const list = alerts();
    const show = skinOn() && isOn();
    ROOT.classList.toggle(ON_CLASS, show);
    if (show) {
      ensureX(list);
    } else {
      removeX();
    }
    const btn = document.getElementById(BTN_ID);
    if (btn) {
      btn.classList.toggle("active", show);
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      btn.title = show ? "隐藏插件提示" : "显示插件提示";
      const lab = btn.querySelector(".jskin-tool-label");
      if (lab) {
        lab.textContent = label(list.length, show);
      }
    }
  }

  function placeGroup(group, after) {
    const menu = document.getElementById("jskin-tool-menu");
    if (menu) {
      if (group.parentElement !== menu) {
        menu.append(group);
      }
      if (typeof window.__jskinToolMenuAdopt === "function") {
        window.__jskinToolMenuAdopt();
      }
      return;
    }
    if (after && group.previousElementSibling !== after) {
      after.after(group);
    }
  }

  function ensureButton() {
    const existing = document.getElementById(GROUP_ID);
    const anchor = toolbarAnchor();
    if (!skinOn() || !anchor || !alerts().length) {
      if (existing) {
        existing.remove();
      }
      if (!skinOn()) {
        ROOT.classList.remove(ON_CLASS);
        removeX();
        return;
      }
      apply();
      return;
    }
    if (existing) {
      placeGroup(existing, anchor);
      apply();
      return;
    }
    const group = el("div", "btn-group toolbar-group me-3");
    group.id = GROUP_ID;
    group.setAttribute("role", "group");
    const btn = el("button", "btn btn-light");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    const icon = document.createElement("i");
    icon.className = "las la-plug";
    btn.append(icon, el("span", "jskin-tool-label"));
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setOn(!isOn());
      apply();
    });
    group.append(btn);
    placeGroup(group, anchor);
    apply();
  }

  function run() {
    scheduled = false;
    busy = true;
    try {
      ensureButton();
    } finally {
      busy = false;
    }
  }
  function schedule() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    requestAnimationFrame(run);
  }

  new MutationObserver(() => {
    if (!busy) {
      schedule();
    }
  }).observe(document.body || ROOT, { childList: true, subtree: true });
  new MutationObserver(schedule).observe(ROOT, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("popstate", schedule);
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      schedule();
    }
  });
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      schedule();
    }
  }, 500);
  schedule();
})();
