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

  const I18n = globalThis.JogetSkinI18n;
  const t = I18n.t;
  function localized(tag, cls, key, values) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    I18n.set(node, key, values);
    return node;
  }
  function localizedHotkey(tag, cls, source) {
    const key = I18n.hotkey(source);
    const node = document.createElement(tag);
    node.className = cls;
    if (key) I18n.set(node, key);
    else node.textContent = source;
    return node;
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function showError(e) {
    I18n.set(errors, "saveError", { reason: (e && e.message) || String(e) });
    errors.hidden = false;
  }
  document.addEventListener("jogetskin:language-error", (e) => showError(e.detail));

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
    I18n.set($("page-title"), "title_" + current);
    document.title = t("title_" + current) + " — Skin for Joget DX";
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
    const blocked = (document.body.getAttribute("data-preview") || "").startsWith("blocked");
    I18n.set($("preview-status"), blocked ? "previewBlocked" : "previewDesc");
  }).observe(document.body, { attributes: true, attributeFilter: ["data-preview"] });

  /* ---------- updates ---------- */
  document.addEventListener("jogetskin:update", (e) => {
    const { state, info } = e.detail;
    const text = $("version-status");
    if (state === "checking") I18n.set(text, "checking");
    else if (state === "latest") I18n.set(text, "latestSettings");
    else if (state === "newer") I18n.set(text, "newer", { version: info.version });
    else if (state === "error") I18n.set(text, "checkFailedSettings");
  });

  function syncUpdateDetails() {
    const status = $("update-status");
    const hint = $("update-hint");
    const state = status.dataset.state;
    // The version row already displays the normal latest/checking result.
    const plainLatest = state === "latest" || state === "checking" || !status.textContent.trim();
    const failed = state === "checkFailed" && $("version-status").getAttribute("data-i18n") === "checkFailedSettings";
    $("update-details").hidden = (plainLatest || failed) && !hint.textContent.trim();
  }
  new MutationObserver(syncUpdateDetails).observe($("update-status"), { childList: true, subtree: true, characterData: true, attributes: true });
  new MutationObserver(syncUpdateDetails).observe($("update-hint"), { childList: true, subtree: true, characterData: true, attributes: true });

  /* ---------- hotkeys ---------- */
  const hotkeyRoot = $("hotkey-groups");
  let customDescription;
  let recordButton;
  let resetButton;
  let editButton;

  function setHotkeyMessage(text, msg) {
    if (msg.startsWith("要带 Ctrl")) I18n.set(text, "hkNeedsModifier");
    else {
      const clash = msg.match(/^和 Joget 的「(.+)」冲突/);
      if (clash) {
        const key = I18n.hotkey(clash[1]);
        I18n.set(text, "hkConflict", { action: key ? I18n.ref(key) : clash[1] });
      } else if (msg === "Could not save the shortcut.") I18n.set(text, "hkSaveFailed");
      else {
        I18n.unset(text);
        text.textContent = msg;
      }
    }
  }

  function renderCustom(msg) {
    if (!recordButton) return;
    const state = hotkeys.state();
    const focused = document.activeElement;
    if (state.recording) I18n.set(recordButton, "hkRecord");
    else {
      I18n.unset(recordButton);
      recordButton.textContent = hotkeys.keys(state.combo).join("+");
    }
    recordButton.classList.toggle("recording", state.recording);
    if (state.recording) I18n.attr(recordButton, "aria-label", "hkRecordAria");
    else I18n.attr(recordButton, "aria-label", "hkChangeAria", { combo: recordButton.textContent });
    recordButton.setAttribute("aria-pressed", String(state.recording));
    I18n.set(editButton, state.recording ? "cancel" : "edit");
    resetButton.hidden = state.recording || state.isDefault;
    if (msg) setHotkeyMessage(customDescription, msg);
    else I18n.set(customDescription, state.recording ? "hkRecordingDesc" : "hkDefaultDesc");
    if (focused === recordButton || focused === editButton || focused === resetButton) {
      const target = !focused.hidden ? focused : editButton;
      target.focus();
    }
  }

  // Put the editable extension shortcut first; keep Joget's own shortcut groups in their original order.
  const groups = [...hotkeys.groups].sort((a, b) => Number(!!b.custom) - Number(!!a.custom));
  for (const group of groups) {
    const heading = localizedHotkey("h2", "", group.title);
    const card = el("div", "card");
    hotkeyRoot.append(heading);
    if (group.custom) {
      const row = el("div", "setting-row hotkey-row");
      const text = el("div", "setting-text");
      text.append(localized("span", "setting-label", "hkCustom"));
      customDescription = el("p", "description");
      customDescription.setAttribute("aria-live", "polite");
      text.append(customDescription);
      const controls = el("div", "controls");
      recordButton = el("button", "hotkey");
      recordButton.type = "button";
      recordButton.id = "hotkey-record";
      editButton = localized("button", "", "edit");
      editButton.type = "button";
      editButton.id = "hotkey-edit";
      resetButton = localized("button", "", "reset");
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
        hotkeyRoot.append(localized("p", "group-note", /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "hkMacNote" : "hkNote"));
      }
      for (const [keys, label] of group.items) {
        const row = el("div", "setting-row hotkey-row");
        const text = el("div", "setting-text");
        text.append(localizedHotkey("span", "setting-label", label));
        const controls = el("div", "controls");
        const separator = group.title === "App Composer 搜索框" && keys[0] === "↑" ? " / " : "+";
        const chip = el("kbd", "hotkey", keys.join(separator));
        // Mouse gestures are the only parts of a shortcut chip that need translation.
        if (keys.includes("拖动") || keys.includes("滚轮")) {
          chip.textContent = "";
          keys.forEach((key, i) => {
            if (i) chip.append(document.createTextNode(separator));
            if (key === "拖动" || key === "滚轮") chip.append(I18n.text(I18n.hotkey(key)));
            else chip.append(document.createTextNode(key));
          });
        }
        controls.append(chip);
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

  I18n.subscribe(() => {
    const current = sections.find((s) => !s.hidden);
    if (current) document.title = t("title_" + current.id.slice("section-".length)) + " — Skin for Joget DX";
  });
  showSection(new URLSearchParams(location.search).get("section"), false);
  if (!CHROME_UPDATES_ITSELF) {
    checkForUpdate(true); // Chrome updates store / policy installs itself (CHROME_UPDATES_ITSELF in popup.js)
  }
})();
