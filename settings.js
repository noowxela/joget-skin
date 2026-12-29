/**
 * Joget Skin — full-page settings. popup.js owns the common settings, sound preview and updates;
 * hotkeys.js exposes its catalogue and recording logic when loaded on this page.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const store = browser.storage.local;
  const sections = [...document.querySelectorAll("main > .content > section")];
  const nav = [...document.querySelectorAll("nav [data-section]")];
  const hotkeys = globalThis.JogetSkinHotkeys;
  const errors = $("save-error");

  const translations = {
    "Joget Skin 扩展加的（可修改）": "Joget Skin (editable)",
    "所有 Builder（工具栏按钮）": "All builders",
    "Process Builder 画布": "Process Builder canvas",
    "App Composer 搜索框": "App Composer search",
    "属性里的代码编辑器（CodeMirror）": "Property code editor (CodeMirror)",
    "保存": "Save",
    "撤销": "Undo",
    "重做": "Redo",
    "重做（Mac 上要按 Control，⌘⇧Z 不会触发）": "Redo (on Mac, use Control; ⌘ + Shift + Z does not trigger it)",
    "复制选中的元素（有复制按钮的 Builder）": "Copy selected elements (in builders with a copy button)",
    "粘贴元素": "Paste elements",
    "关闭快捷导航；没开时关闭属性面板": "Close Quick Nav, or close the properties panel",
    "平移画布": "Pan the canvas",
    "横向滚动": "Scroll horizontally",
    "放大 / 缩小": "Zoom in / out",
    "在搜索建议里上下选": "Move between search suggestions",
    "套用选中的建议": "Apply the selected suggestion",
    "输入框为空时移除前一个标签筛选": "Remove the previous tag filter when the input is empty",
    "查找 / 替换": "Find / replace",
    "下一个（Shift+F3 上一个）": "Next (Shift+F3 for previous)",
    "关闭查找栏": "Close the find bar",
    "帮助": "Help",
    "全屏": "Fullscreen",
    "放大 / 缩小字号": "Increase / decrease font size",
    "缩进（Shift+Tab 取消缩进）": "Indent (Shift+Tab to outdent)",
    "拖动": "Drag",
    "滚轮": "Scroll",
    "复制": "Copy",
    "粘贴": "Paste"
  };
  const tr = (s) => translations[s] || s;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function showError(e) {
    errors.textContent = "Could not save or load settings: " + ((e && e.message) || String(e));
    errors.hidden = false;
  }

  /* ---------- routing ---------- */
  function showSection(id, replace) {
    const section = sections.find((s) => s.id === "section-" + id) || $("section-general");
    const current = section.id.slice("section-".length);
    const previous = sections.find((s) => !s.hidden);
    if (previous && previous !== section && hotkeys.isRecording()) hotkeys.cancel();
    for (const s of sections) s.hidden = s !== section;
    for (const a of nav) {
      if (a.dataset.section === current) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    const slot = section.querySelector("[data-about-slot]");
    const about = $("about-group");
    about.hidden = !slot;
    if (slot) slot.append(about);
    about.querySelector("h2").hidden = current === "about";
    $("page-title").textContent = section.dataset.title;
    document.title = section.dataset.title + " — Joget Skin";
    if (replace) {
      const url = new URL(location.href);
      url.searchParams.set("section", current);
      history.replaceState(null, "", url);
    }
  }

  for (const a of nav) {
    a.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      showSection(a.dataset.section, true);
      window.scrollTo(0, 0);
    });
  }
  window.addEventListener("popstate", () => {
    showSection(new URLSearchParams(location.search).get("section"), false);
  });

  /* ---------- live synchronization with the popup and Joget pages ---------- */
  const defaults = {
    jogetSkinEnabled: true,
    jogetSkinTheme: "default",
    jogetSkinSaveChime: true,
    jogetSkinChimeSound: JogetSkinChime.DEFAULT,
    jogetSkinBlockSw: false,
    jogetSkinComposerShowOthers: false
  };
  const values = { ...defaults };

  function renderValues() {
    const enabled = values.jogetSkinEnabled !== false;
    const chime = values.jogetSkinSaveChime !== false;
    $("toggle").checked = enabled;
    $("theme").value = values.jogetSkinTheme === "indigo" ? "indigo" : "default";
    $("chime").checked = chime;
    $("sound").value = Object.prototype.hasOwnProperty.call(JogetSkinChime.SOUNDS, values.jogetSkinChimeSound)
      ? values.jogetSkinChimeSound : JogetSkinChime.DEFAULT;
    $("swblock").checked = values.jogetSkinBlockSw === true;
    $("show-others").checked = values.jogetSkinComposerShowOthers === true;
    $("theme").disabled = !enabled;
    $("chime").disabled = !enabled;
    $("sound").disabled = !enabled || !chime;
    $("show-others").disabled = !enabled;
  }

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    let changed = false;
    for (const key of Object.keys(defaults)) {
      if (changes[key]) {
        values[key] = changes[key].newValue === undefined ? defaults[key] : changes[key].newValue;
        changed = true;
      }
    }
    if (changed) renderValues();
  });

  store.get(defaults).then((result) => {
    Object.assign(values, result);
    renderValues();
  }).catch(showError);

  $("show-others").addEventListener("change", () => {
    errors.hidden = true;
    store.set({ jogetSkinComposerShowOthers: $("show-others").checked }).catch((e) => {
      showError(e);
      renderValues();
    });
  });

  new MutationObserver(() => {
    if ((document.body.getAttribute("data-preview") || "").startsWith("blocked")) {
      $("preview-status").textContent = "Audio playback was blocked by the browser.";
    } else {
      $("preview-status").textContent = "Listen to the selected sound.";
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-preview"] });

  /* ---------- updates ---------- */
  document.addEventListener("jogetskin:update", (e) => {
    const { state, info } = e.detail;
    const text = $("version-status");
    if (state === "checking") text.textContent = "Checking for updates…";
    else if (state === "latest") text.textContent = "You are using the latest version";
    else if (state === "newer") text.textContent = "A new version is available: " + info.version;
    else if (state === "error") text.textContent = "Could not check for updates. Try again later.";
  });

/* Translate the shared popup's update messages for this page. */
  const updateTranslations = [
    ["下载新的 Chrome 版 zip，解压覆盖原来的文件夹，再到 chrome://extensions 点「重新加载」。", "Download the new Chrome zip, extract it over the existing folder, then click Reload in chrome://extensions."],
    ["Chrome 版是「加载已解压的扩展程序」安装的，不会自动更新。", "The Chrome version was loaded as an unpacked extension and does not update automatically."],
    ["从 about:debugging 临时加载的扩展不会自动更新，请安装签名 xpi。", "Extensions loaded temporarily from about:debugging do not update automatically. Install the signed XPI."],
    ["当前安装不会自动更新。请安装签名 xpi。", "This installation does not update automatically. Install the signed XPI."],
    ["请到 about:addons 的齿轮菜单点「检查更新」，或等大约 24 小时自动更新。", "Open the gear menu in about:addons and choose Check for Updates, or wait about 24 hours for an automatic update."],
    ["打开附加组件管理页", "Open add-ons manager"],
    ["打开扩展管理页", "Open extensions manager"],
    ["打开下载页", "Open download page"],
    ["立即更新", "Update now"],
    ["更新日志", "Changelog"],
    ["刚才已经检查过，请稍后再试。", "An update check just ran. Try again later."],
    ["检查失败：", "Update failed: "],
    ["网络错误", "network error"],
    ["清单里没有这个扩展", "extension missing from update feed"],
    ["清单无效", "invalid update feed"],
    ["未知状态", "unknown status"],
    ["未知错误", "unknown error"]
  ];
  function translateUpdates() {
    for (const root of [$("update-status"), $("update-hint")]) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        let value = node.nodeValue;
        value = value.replace(/^有新版本 v(.+)，正在准备安装，完成后会重新加载扩展。$/, "Version $1 is available. The extension will reload when it is ready to install.");
        value = value.replace(/^有新版本 v(.+)$/, "Version $1 is available");
        value = value.replace(/无法打开设置：/g, "Could not open settings: ");
        for (const [from, to] of updateTranslations) value = value.split(from).join(to);
        if (value !== node.nodeValue) node.nodeValue = value;
      }
    }
  }

  function syncUpdateDetails() {
    translateUpdates();
    const status = $("update-status");
    const hint = $("update-hint");
    const value = $("version-status").textContent;
    // The version row already displays the normal latest/checking result.
    const plainLatest = status.textContent.trim() === "已是最新版" ||
      status.textContent.trim() === "检查中…" ||
      (!status.textContent.trim());
    const failed = status.textContent.startsWith("Update failed:") && value.startsWith("Could not check");
    $("update-details").hidden = (plainLatest || failed) && !hint.textContent.trim();
  }
  new MutationObserver(syncUpdateDetails).observe($("update-status"), { childList: true, subtree: true, characterData: true });
  new MutationObserver(syncUpdateDetails).observe($("update-hint"), { childList: true, subtree: true, characterData: true, attributes: true });

  /* ---------- hotkeys ---------- */
  const hotkeyRoot = $("hotkey-groups");
  let customDescription;
  let recordButton;
  let resetButton;
  let editButton;

  function hotkeyMessage(msg) {
    if (!msg) return "";
    if (msg.startsWith("要带 Ctrl")) return "Use Ctrl, ⌘ or Alt, or a function key (F1–F12), to avoid triggering the shortcut while typing.";
    const clash = msg.match(/^和 Joget 的「(.+)」冲突/);
    if (clash) return "This conflicts with Joget's “" + tr(clash[1]) + "” shortcut. Choose another combination.";
    return msg;
  }

  function renderCustom(msg) {
    if (!recordButton) return;
    const state = hotkeys.state();
    const focused = document.activeElement;
    recordButton.textContent = state.recording ? "Press shortcut…" : hotkeys.keys(state.combo).map(tr).join("+");
    recordButton.classList.toggle("recording", state.recording);
    recordButton.setAttribute("aria-label", state.recording ? "Recording shortcut. Press Escape to cancel." : "Change shortcut: " + recordButton.textContent);
    recordButton.setAttribute("aria-pressed", String(state.recording));
    editButton.textContent = state.recording ? "Cancel" : "Edit";
    resetButton.hidden = state.recording || state.isDefault;
    customDescription.textContent = msg
      ? hotkeyMessage(msg)
      : state.recording
        ? "Press a combination with Ctrl, ⌘ or Alt, or F1–F12. Press Esc to cancel."
        : "Skipped while typing in the property code editor.";
    if (focused === recordButton || focused === editButton || focused === resetButton) {
      const target = !focused.hidden ? focused : editButton;
      target.focus();
    }
  }

  // Put the editable extension shortcut first; keep Joget's own shortcut groups in their original order.
  const groups = [...hotkeys.groups].sort((a, b) => Number(!!b.custom) - Number(!!a.custom));
  for (const group of groups) {
    const heading = el("h2", "", tr(group.title));
    const card = el("div", "card");
    hotkeyRoot.append(heading);
    if (group.custom) {
      const row = el("div", "setting-row hotkey-row");
      const text = el("div", "setting-text");
      text.append(el("span", "setting-label", "Toggle left panel and Quick Nav"));
      customDescription = el("p", "description");
      customDescription.setAttribute("aria-live", "polite");
      text.append(customDescription);
      const controls = el("div", "controls");
      recordButton = el("button", "hotkey");
      recordButton.type = "button";
      recordButton.id = "hotkey-record";
      editButton = el("button", "", "Edit");
      editButton.type = "button";
      editButton.id = "hotkey-edit";
      resetButton = el("button", "", "Reset");
      resetButton.type = "button";
      resetButton.id = "hotkey-reset";
      const toggleRecording = () => {
        if (hotkeys.isRecording()) hotkeys.cancel();
        else hotkeys.start();
      };
      recordButton.addEventListener("click", toggleRecording);
      editButton.addEventListener("click", toggleRecording);
      resetButton.addEventListener("click", () => hotkeys.reset());
      controls.append(recordButton, editButton, resetButton);
      row.append(text, controls);
      card.append(row);
    } else {
      if (group.note) {
        hotkeyRoot.append(el("p", "group-note", /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
          ? "Joget treats ⌘ as Ctrl, so either key works. These shortcuts also work when the canvas or an input is focused."
          : "These shortcuts also work when the canvas or an input is focused."));
      }
      for (const [keys, label] of group.items) {
        const row = el("div", "setting-row hotkey-row");
        const text = el("div", "setting-text");
        text.append(el("span", "setting-label", tr(label)));
        const controls = el("div", "controls");
        const separator = group.title === "App Composer 搜索框" && keys[0] === "↑" ? " / " : "+";
        controls.append(el("kbd", "hotkey", keys.map(tr).join(separator)));
        row.append(text, controls);
        card.append(row);
      }
    }
    hotkeyRoot.append(card);
  }
  hotkeys.subscribe(renderCustom);
  renderCustom();

  window.addEventListener("keydown", (e) => {
    if (!hotkeys.isRecording()) return;
    if (e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    hotkeys.record(e);
  }, true);
  document.addEventListener("mousedown", (e) => {
    if (hotkeys.isRecording() && !recordButton.contains(e.target) && !editButton.contains(e.target)) {
      hotkeys.cancel();
    }
  });
  window.addEventListener("blur", () => {
    if (hotkeys.isRecording()) hotkeys.cancel();
  });

  showSection(new URLSearchParams(location.search).get("section"), false);
  checkForUpdate(true);
})();
