/**
 * Joget Skin — single toolbar menu that gathers process / UI copy, Canvas
 * Controls, plugin warning banners (v1.4.5), and hotkeys (v1.4.3). Loaded on builder* (including /builders).
 * The dropdown is portaled to document.body so #top-panel { overflow: hidden }
 * cannot clip it. Existing button ids stay the same; this file only hosts them.
 */
(function () {
  "use strict";

  if (window !== window.top || window.__jskinToolMenuLoaded) {
    return;
  }
  window.__jskinToolMenuLoaded = true;

  const ROOT = document.documentElement;
  const SKIN_CLASS = "joget-skin";
  const GROUP_ID = "jskin-tool-group";
  const BTN_ID = "jskin-tool-btn";
  const MENU_ID = "jskin-tool-menu";
  const OTHERS_GROUP_ID = "jskin-others-group";
  const MENU_ORDER = ["jskin-cc-group", "jskin-pa-group", "jskin-hotkeys-group", "jskin-pcopy-group", "jskin-ucopy-group"];
  const CLOSE_MS = 200;

  let closeTimer = null;
  let busy = false;
  let scheduled = false;

  const skinOn = () => ROOT.classList.contains(SKIN_CLASS);

  function onBuilderPage() {
    return !!document.querySelector("#builderToolbar .advanced-tools-toogle");
  }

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

  function isOpen() {
    const btn = document.getElementById(BTN_ID);
    return !!(btn && btn.getAttribute("aria-expanded") === "true");
  }

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function scheduleClose() {
    cancelClose();
    closeTimer = setTimeout(closeMenu, CLOSE_MS);
  }

  function decorateItems() {
    const cc = document.getElementById("jskin-cc-btn");
    if (cc) {
      let lab = cc.querySelector(".jskin-tool-label");
      if (!lab) {
        lab = el("span", "jskin-tool-label");
        cc.append(lab);
      }
      const on = cc.getAttribute("aria-pressed") === "true" || ROOT.classList.contains("jskin-cc-on");
      lab.textContent = on ? "Canvas Controls  ✓ 已显示" : "Canvas Controls（已隐藏）";
    }
    const hk = document.getElementById("jskin-hotkeys-btn");
    if (hk && !hk.querySelector(".jskin-tool-label")) {
      hk.append(el("span", "jskin-tool-label", "快捷键"));
    }
  }

  function positionMenu() {
    const btn = document.getElementById(BTN_ID);
    const menu = document.getElementById(MENU_ID);
    if (!btn || !menu) {
      return;
    }
    const r = btn.getBoundingClientRect();
    menu.style.top = Math.round(r.bottom + 2) + "px";
    let left = r.left;
    const width = menu.offsetWidth || 240;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, r.right - width);
    }
    menu.style.left = Math.round(left) + "px";
  }

  function openMenu() {
    const btn = document.getElementById(BTN_ID);
    const menu = document.getElementById(MENU_ID);
    if (!btn || !menu) {
      return;
    }
    adopt();
    decorateItems();
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    if (menu.parentElement !== document.body) {
      document.body.append(menu);
    }
    positionMenu();
  }

  function closeMenu() {
    cancelClose();
    hideTip();
    const btn = document.getElementById(BTN_ID);
    const menu = document.getElementById(MENU_ID);
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
    }
    if (menu) {
      menu.hidden = true;
    }
  }

  function adopt() {
    const menu = document.getElementById(MENU_ID);
    if (!menu) {
      return;
    }
    for (const id of MENU_ORDER) {
      const g = document.getElementById(id);
      if (g && g.parentElement !== menu) {
        menu.append(g);
      }
    }
    // keep declared order even if a later group was appended first
    MENU_ORDER.forEach((id) => {
      const g = document.getElementById(id);
      if (g && g.parentElement === menu) {
        menu.append(g);
      }
    });
    decorateItems();
  }
  window.__jskinToolMenuAdopt = adopt;

  function bindMenu(menu) {
    if (menu.dataset.jskinBound) {
      return;
    }
    menu.dataset.jskinBound = "1";
    menu.addEventListener("mouseenter", cancelClose);
    menu.addEventListener("mouseleave", scheduleClose);
    menu.addEventListener("click", (e) => {
      if (e.target.closest("button")) {
        setTimeout(closeMenu, 0);
      }
    });
  }

  function ensure() {
    if (!skinOn() || !onBuilderPage()) {
      const group = document.getElementById(GROUP_ID);
      const menu = document.getElementById(MENU_ID);
      if (group) {
        group.remove();
      }
      if (menu) {
        menu.remove();
      }
      return;
    }
    const anchor = document.querySelector("#builderToolbar .advanced-tools-toogle");
    if (!anchor) {
      return;
    }
    const others = document.getElementById(OTHERS_GROUP_ID);
    const after = others || anchor;
    let group = document.getElementById(GROUP_ID);
    let menu = document.getElementById(MENU_ID);
    if (!group) {
      group = el("div", "btn-group toolbar-group me-3");
      group.id = GROUP_ID;
      group.setAttribute("role", "group");
      const btn = el("button", "btn btn-light");
      btn.id = BTN_ID;
      btn.type = "button";
      // no title: Joget would turn it into a tooltip under the pointer, on top of the menu that opens on hover
      btn.setAttribute("aria-label", "Skin for Joget DX");
      btn.setAttribute("aria-haspopup", "menu");
      btn.setAttribute("aria-expanded", "false");
      const icon = document.createElement("i");
      icon.className = "las la-wrench";
      btn.append(icon, el("span", "jskin-tool-btn-text", "Skin"), el("span", "jskin-tool-caret", "▾"));
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        cancelClose();
        if (isOpen()) {
          closeMenu();
        } else {
          openMenu();
        }
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeMenu();
          btn.focus();
        }
      });
      group.addEventListener("mouseenter", () => {
        cancelClose();
        openMenu();
      });
      group.addEventListener("mouseleave", scheduleClose);
      group.append(btn);
      after.after(group);
      menu = el("div", "jskin-tool-menu");
      menu.id = MENU_ID;
      menu.setAttribute("role", "menu");
      menu.hidden = true;
      document.body.append(menu);
      bindMenu(menu);
    } else if (group.previousElementSibling !== after) {
      after.after(group);
    }
    if (menu) {
      bindMenu(menu);
    }
    adopt();
  }

  function run() {
    scheduled = false;
    busy = true;
    try {
      ensure();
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

  /*
   * Tooltips for the items inside the menu. Joget's jQuery UI tooltip (builder/builder.js:650-691)
   * opens at once at pointer+5px, so it covered the menu item below the pointer. For elements in
   * the tool group / menu we take the title away before Joget sees it (capture phase on mouseover)
   * and show our own: 600 ms delay, pointer-events:none (CSS), beside the menu, gone on
   * mousedown / scroll / leave / Esc.
   */
  const TIP_ID = "jskin-tool-tip";
  const TIP_DELAY_MS = 600;
  let tipTimer = null;
  let tipFor = null;

  function takeTitle(node) {
    const t = node.getAttribute("title");
    if (t) {
      node.dataset.jskinTip = t;
      if (!node.hasAttribute("aria-label") && !(node.textContent || "").trim()) {
        node.setAttribute("aria-label", t);
      }
      node.removeAttribute("title");
    }
    return node.dataset.jskinTip || "";
  }

  function hideTip() {
    if (tipTimer) {
      clearTimeout(tipTimer);
      tipTimer = null;
    }
    tipFor = null;
    const tip = document.getElementById(TIP_ID);
    if (tip) {
      tip.hidden = true;
    }
  }

  function showTip(node) {
    tipTimer = null;
    const text = takeTitle(node);
    if (!text || !node.isConnected || !node.matches(":hover")) {
      return;
    }
    let tip = document.getElementById(TIP_ID);
    if (!tip) {
      tip = el("div");
      tip.id = TIP_ID;
      tip.setAttribute("role", "tooltip");
      document.body.append(tip);
    }
    tip.textContent = text;
    tip.hidden = false;
    const r = node.getBoundingClientRect();
    const menu = document.getElementById(MENU_ID);
    const m = menu && !menu.hidden ? menu.getBoundingClientRect() : r;
    const w = tip.offsetWidth;
    // beside the menu (right, else left), level with the item; never over the menu itself
    let left = m.right + 6;
    if (left + w > window.innerWidth - 8) {
      left = Math.max(8, m.left - 6 - w);
    }
    const top = Math.min(Math.max(8, r.top + (r.height - tip.offsetHeight) / 2), window.innerHeight - tip.offsetHeight - 8);
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
  }

  document.addEventListener("mouseover", (e) => {
    const t = e.target;
    const node = t && t.closest && t.closest("#" + GROUP_ID + " [title], #" + MENU_ID + " [title], #" + MENU_ID + " [data-jskin-tip]");
    if (!node) {
      return;
    }
    if (node.id === BTN_ID) {
      return;
    }
    takeTitle(node); // before Joget's own mouseover handler sees a title
    if (node === tipFor) {
      return;
    }
    hideTip();
    tipFor = node;
    tipTimer = setTimeout(() => showTip(node), TIP_DELAY_MS);
  }, true);
  document.addEventListener("mouseout", (e) => {
    if (tipFor && !tipFor.contains(e.relatedTarget)) {
      hideTip();
    }
  }, true);
  document.addEventListener("mousedown", hideTip, true);
  window.addEventListener("scroll", hideTip, true);
  window.addEventListener("wheel", hideTip, { capture: true, passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hideTip();
    }
    if (e.key === "Escape" && isOpen()) {
      closeMenu();
    }
  });
  document.addEventListener("click", (e) => {
    const group = document.getElementById(GROUP_ID);
    const menu = document.getElementById(MENU_ID);
    if (!isOpen()) {
      return;
    }
    if (group && group.contains(e.target)) {
      return;
    }
    if (menu && menu.contains(e.target)) {
      return;
    }
    closeMenu();
  });
  window.addEventListener("resize", () => {
    if (isOpen()) {
      positionMenu();
    }
  });

  new MutationObserver(() => {
    if (!busy) {
      schedule();
    }
  }).observe(document.body || ROOT, { childList: true, subtree: true });
  new MutationObserver(schedule).observe(ROOT, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("popstate", schedule);
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      closeMenu();
      schedule();
    }
  }, 500);
  schedule();
})();
