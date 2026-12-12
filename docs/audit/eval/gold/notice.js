/**
 * Joget Skin — hide / show Joget's information banners (eval reference solution for T1).
 *   <div class="alert alert-info builder-notice">…</div>
 * Hidden by default under html.joget-skin (builder.css), shown again from the "Joget Skin ▾" menu.
 * State: localStorage.jogetSkinNotice ("1" shown / anything else hidden).
 * The menu item only exists while at least one banner is on the page.
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinNoticeLoaded) {
    return;
  }
  window.__jskinNoticeLoaded = true;

  const ROOT = document.documentElement;
  const ON_CLASS = "jskin-notice-on";
  const GROUP_ID = "jskin-notice-group";
  const BTN_ID = "jskin-notice-btn";
  const KEY = "jogetSkinNotice";
  const SEL = ".alert.builder-notice";

  const skinOn = () => ROOT.classList.contains("joget-skin");
  const isOn = () => localStorage.getItem(KEY) === "1";
  const setOn = (v) => localStorage.setItem(KEY, v ? "1" : "0");
  const notices = () => [...document.querySelectorAll(SEL)];
  const anchor = () => document.querySelector("#builderToolbar .advanced-tools-toogle");

  let busy = false;
  let scheduled = false;

  function apply() {
    const show = skinOn() && isOn();
    ROOT.classList.toggle(ON_CLASS, show);
    const btn = document.getElementById(BTN_ID);
    if (btn) {
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      btn.title = show ? "隐藏信息提示" : "显示信息提示";
      btn.querySelector(".jskin-tool-label").textContent =
        "信息提示（" + notices().length + " 条" + (show ? "） ✓ 已显示" : "，已隐藏）");
    }
  }

  function placeGroup(group) {
    const menu = document.getElementById("jskin-tool-menu");
    if (menu) {
      if (group.parentElement !== menu) {
        menu.append(group);
      }
      if (typeof window.__jskinToolMenuAdopt === "function") {
        window.__jskinToolMenuAdopt();
      }
    } else if (anchor() && group.previousElementSibling !== anchor().parentElement) {
      anchor().parentElement.after(group);
    }
  }

  function ensureButton() {
    const existing = document.getElementById(GROUP_ID);
    if (!skinOn() || !anchor() || !notices().length) {
      if (existing) {
        existing.remove();
      }
      apply();
      return;
    }
    if (existing) {
      placeGroup(existing);
      apply();
      return;
    }
    const group = document.createElement("div");
    group.className = "btn-group toolbar-group me-3";
    group.id = GROUP_ID;
    const btn = document.createElement("button");
    btn.className = "btn btn-light";
    btn.id = BTN_ID;
    btn.type = "button";
    const icon = document.createElement("i");
    icon.className = "las la-info-circle";
    const lab = document.createElement("span");
    lab.className = "jskin-tool-label";
    btn.append(icon, lab);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setOn(!isOn());
      apply();
    });
    group.append(btn);
    placeGroup(group);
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
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(run);
    }
  }

  new MutationObserver(() => {
    if (!busy) {
      schedule();
    }
  }).observe(document.body || ROOT, { childList: true, subtree: true });
  new MutationObserver(schedule).observe(ROOT, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      schedule();
    }
  });
  schedule();
})();
