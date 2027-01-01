/**
 * Skin for Joget DX — shared translations for the settings page and toolbar popup.
 * Not loaded by content scripts; Joget pages keep their existing UI.
 */
(function () {
  "use strict";
  const KEY = "uiLang";
  const DICT = {
    "en": {
      "settings": "Settings",
      "navLabel": "Settings sections",
      "nav_general": "General",
      "nav_builder": "Builder",
      "nav_theme": "Theme",
      "nav_sound": "Sound",
      "nav_hotkeys": "Hotkeys",
      "nav_about": "About",
      "title_general": "General settings",
      "title_builder": "Builder settings",
      "title_theme": "Theme settings",
      "title_sound": "Sound settings",
      "title_hotkeys": "Hotkeys settings",
      "title_about": "About",
      "language": "Language",
      "languageDesc": "Choose the language for the settings page and the toolbar popup. System follows your browser's display language.",
      "langSystem": "System",
      "permission": "Skin for Joget DX does not yet have permission to run automatically on Joget pages.",
      "permissionGrant": "Always allow on all Joget sites",
      "permissionRefresh": "After granting access, refresh any open Joget pages.",
      "enable": "Enable Skin for Joget DX",
      "enableDesc": "Clean up Joget pages and apply your selected theme. Turning this off restores Joget immediately, without refreshing.",
      "swblock": "Block Joget service workers",
      "swblockDesc": "When enabled, this removes Joget's existing service workers and clears their caches on this site after you refresh the page. It works independently of the enable switch above. Offline features and push notifications will stop working.",
      "showOthers": "Show other builders",
      "showOthersDesc": "Show all builder types in App Composer. When off, only Form, List, UI and Process Builder are shown.",
      "composerNote": "By default, App Composer groups Form Builder items by table name. Collapsed groups are remembered separately for each app.",
      "pageVisibility": "Page-specific visibility",
      "canvasAlerts": "Canvas controls and plugin alerts",
      "canvasAlertsDesc": "These are saved in each Joget site's browser storage. Change them from the Skin menu in that site's builder toolbar.",
      "theme": "Theme",
      "themeDesc": "Choose the appearance of Joget's builder pages and userviews. Changes apply immediately.",
      "themeDefault": "Original (Joget default)",
      "chime": "Save confirmation sound",
      "chimeDesc": "Play a sound when you save successfully in a Joget builder.",
      "sound": "Sound",
      "soundDesc": "Choose the sound to play. Selecting a sound also previews it.",
      "soft": "Soft chime",
      "marimba": "Marimba",
      "bubble": "Bubble",
      "previewSound": "Preview sound",
      "preview": "Preview",
      "previewDesc": "Listen to the selected sound.",
      "previewBlocked": "Audio playback was blocked by the browser.",
      "hotkeysIntro": "Builder shortcuts from Joget DX 9.1.2 and the shortcut added by Skin for Joget DX. Only the Skin for Joget DX shortcut can be changed; you can also edit it from the keyboard button in the builder toolbar.",
      "updatesHelp": "Updates and help",
      "version": "Version {version}",
      "versionInitial": "Check for updates to see if you are using the latest version.",
      "changelog": "Changelog",
      "updates": "Updates",
      "updatesDesc": "Checks automatically when this page opens, and once a day when you open the popup.",
      "checkUpdates": "Check for updates",
      "help": "Help",
      "helpDesc": "Learn how to use Skin for Joget DX and get help troubleshooting.",
      "readme": "README",
      "savedNote": "Settings are saved automatically and shared with the toolbar popup.",
      "allSettings": "All settings",
      "unknownError": "unknown error",
      "networkError": "network error",
      "invalidFeed": "invalid update feed",
      "missingAddon": "extension missing from update feed",
      "unknownStatus": "unknown status",
      "openSettingsFailed": "Could not open settings: {reason}",
      "latest": "You are up to date",
      "latestSettings": "You are using the latest version",
      "newer": "A new version v{version} is available",
      "updateNow": "Update now",
      "chromeDev": "The Chrome version was loaded as an unpacked extension and does not update automatically.",
      "firefoxDev": "Extensions loaded temporarily from about:debugging do not update automatically. Install the signed XPI.",
      "chromeUpdate": "Download the new Chrome zip, extract it over the existing folder, then click Reload in chrome://extensions.",
      "openDownload": "Open download page",
      "openExtensions": "Open extensions manager",
      "updateInstalling": "Version {version} is available. The extension will reload when it is ready to install.",
      "throttled": "An update check just ran. Try again later.",
      "noAutoUpdate": "This installation does not update automatically. Install the signed XPI.",
      "checkFailed": "Update failed: {reason}",
      "firefoxUpdate": "Open the gear menu in about:addons and choose Check for Updates, or wait about 24 hours for an automatic update.",
      "openAddons": "Open add-ons manager",
      "checking": "Checking for updates…",
      "checkFailedSettings": "Could not check for updates. Try again later.",
      "saveError": "Could not save or load settings: {reason}",
      "hkCustom": "Toggle left panel and Quick Nav",
      "hkRecord": "Press shortcut…",
      "hkRecordAria": "Recording shortcut. Press Escape to cancel.",
      "hkChangeAria": "Change shortcut: {combo}",
      "cancel": "Cancel",
      "edit": "Edit",
      "reset": "Reset",
      "hkNeedsModifier": "Use Ctrl, ⌘ or Alt, or a function key (F1–F12), to avoid triggering the shortcut while typing.",
      "hkConflict": "This conflicts with Joget's “{action}” shortcut. Choose another combination.",
      "hkRecordingDesc": "Press a combination with Ctrl, ⌘ or Alt, or F1–F12. Press Esc to cancel.",
      "hkDefaultDesc": "Skipped while typing in the property code editor.",
      "hkSaveFailed": "Could not save the shortcut.",
      "hkMacNote": "Joget treats ⌘ as Ctrl, so either key works. These shortcuts also work when the canvas or an input is focused.",
      "hkNote": "These shortcuts also work when the canvas or an input is focused.",
      "hkGroupCustom": "Skin for Joget DX (editable)",
      "hkGroupAll": "All builders",
      "hkGroupProcess": "Process Builder canvas",
      "hkGroupComposer": "App Composer search",
      "hkGroupCode": "Property code editor (CodeMirror)",
      "hkSave": "Save",
      "hkUndo": "Undo",
      "hkRedo": "Redo",
      "hkRedoMac": "Redo (on Mac, use Control; ⌘ + Shift + Z does not trigger it)",
      "hkCopySelected": "Copy selected elements (in builders with a copy button)",
      "hkPasteElements": "Paste elements",
      "hkCloseNav": "Close Quick Nav, or close the properties panel",
      "hkPan": "Pan the canvas",
      "hkHorizontal": "Scroll horizontally",
      "hkZoom": "Zoom in / out",
      "hkSuggest": "Move between search suggestions",
      "hkApply": "Apply the selected suggestion",
      "hkRemoveFilter": "Remove the previous tag filter when the input is empty",
      "hkFind": "Find / replace",
      "hkNext": "Next (Shift+F3 for previous)",
      "hkCloseFind": "Close the find bar",
      "hkHelp": "Help",
      "hkFullscreen": "Fullscreen",
      "hkFont": "Increase / decrease font size",
      "hkIndent": "Indent (Shift+Tab to outdent)",
      "hkDrag": "Drag",
      "hkScroll": "Scroll",
      "hkCopy": "Copy",
      "hkPaste": "Paste"
    },
    "zh": {
      "settings": "设置",
      "navLabel": "设置分区",
      "nav_general": "通用",
      "nav_builder": "Builder",
      "nav_theme": "主题",
      "nav_sound": "声音",
      "nav_hotkeys": "快捷键",
      "nav_about": "关于",
      "title_general": "通用设置",
      "title_builder": "Builder 设置",
      "title_theme": "主题设置",
      "title_sound": "声音设置",
      "title_hotkeys": "快捷键设置",
      "title_about": "关于",
      "language": "语言",
      "languageDesc": "选择设置页和工具栏弹窗的显示语言。「跟随系统」会使用浏览器的界面语言。",
      "langSystem": "跟随系统",
      "permission": "还没有「自动在 Joget 页面启用」的权限，所以要先点一下这个按钮皮肤才会出现。",
      "permissionGrant": "一直允许（所有 Joget 网站）",
      "permissionRefresh": "授权后，请刷新已打开的 Joget 页面。",
      "enable": "启用 Skin for Joget DX",
      "enableDesc": "关闭后隐藏项、App Composer 布局、主题和提示音全部还原成 Joget 原样，不用刷新页面。",
      "swblock": "不让 Joget 注册 Service Worker（PWA 缓存）",
      "swblockDesc": "勾上后会注销本站已有的 Joget Service Worker、清掉它的缓存，刷新页面后生效；不受上面「启用」开关影响。离线功能和推送通知会失效。",
      "showOthers": "显示其他 Builder",
      "showOthersDesc": "在 App Composer 中显示所有类型的 Builder。关闭后只显示 Form、List、UI 和 Process Builder。",
      "composerNote": "App Composer 默认按表名对 Form Builder 项目分组，并分别记住每个应用中折叠的分组。",
      "pageVisibility": "按网站保存的显示设置",
      "canvasAlerts": "画布控件和插件提示",
      "canvasAlertsDesc": "这些设置保存在各个 Joget 网站的浏览器存储中。可在对应网站的 Builder 工具栏中，通过「Skin」菜单修改。",
      "theme": "主题",
      "themeDesc": "选择 Joget Builder 页面和 userview 的外观，修改后立即生效。",
      "themeDefault": "原本 (Joget 默认)",
      "chime": "保存成功提示音",
      "chimeDesc": "在 Joget Builder 中保存成功时播放提示音。",
      "sound": "提示音",
      "soundDesc": "选择要播放的提示音，选择后会自动试听。",
      "soft": "柔和叮咚",
      "marimba": "木琴",
      "bubble": "泡泡",
      "previewSound": "试听提示音",
      "preview": "试听",
      "previewDesc": "试听当前选择的提示音。",
      "previewBlocked": "浏览器阻止了音频播放。",
      "hotkeysIntro": "这里列出 Joget DX 9.1.2 的 Builder 快捷键和 Skin for Joget DX 添加的快捷键。只有 Skin for Joget DX 的快捷键可以修改；也可以点击 Builder 工具栏中的键盘按钮进行修改。",
      "updatesHelp": "更新与帮助",
      "version": "版本 {version}",
      "versionInitial": "检查更新，确认当前是否为最新版本。",
      "changelog": "更新日志",
      "updates": "更新",
      "updatesDesc": "打开此页面时会自动检查更新；打开弹窗时每天自动检查一次。",
      "checkUpdates": "检查更新",
      "help": "帮助",
      "helpDesc": "了解 Skin for Joget DX 的使用方法，并获取故障排查帮助。",
      "readme": "使用说明",
      "savedNote": "设置会自动保存，并与工具栏弹窗同步。",
      "allSettings": "全部设置",
      "unknownError": "未知错误",
      "networkError": "网络错误",
      "invalidFeed": "清单无效",
      "missingAddon": "清单里没有这个扩展",
      "unknownStatus": "未知状态",
      "openSettingsFailed": "无法打开设置：{reason}",
      "latest": "已是最新版",
      "latestSettings": "已是最新版",
      "newer": "有新版本 v{version}",
      "updateNow": "立即更新",
      "chromeDev": "Chrome 版是「加载已解压的扩展程序」安装的，不会自动更新。",
      "firefoxDev": "从 about:debugging 临时加载的扩展不会自动更新，请安装签名 xpi。",
      "chromeUpdate": "下载新的 Chrome 版 zip，解压覆盖原来的文件夹，再到 chrome://extensions 点「重新加载」。",
      "openDownload": "打开下载页",
      "openExtensions": "打开扩展管理页",
      "updateInstalling": "有新版本 v{version}，正在准备安装，完成后会重新加载扩展。",
      "throttled": "刚才已经检查过，请稍后再试。",
      "noAutoUpdate": "当前安装不会自动更新。请安装签名 xpi。",
      "checkFailed": "检查失败：{reason}",
      "firefoxUpdate": "请到 about:addons 的齿轮菜单点「检查更新」，或等大约 24 小时自动更新。",
      "openAddons": "打开附加组件管理页",
      "checking": "检查中…",
      "checkFailedSettings": "检查更新失败，请稍后重试。",
      "saveError": "无法保存或读取设置：{reason}",
      "hkCustom": "收起 / 展开左侧面板和 Quick Nav",
      "hkRecord": "请按新组合键…",
      "hkRecordAria": "正在录制快捷键，按 Esc 取消。",
      "hkChangeAria": "修改快捷键：{combo}",
      "cancel": "取消",
      "edit": "修改",
      "reset": "恢复默认",
      "hkNeedsModifier": "要带 Ctrl / ⌘ / Alt（或用 F1-F12），不然打字时会误触。",
      "hkConflict": "和 Joget 的「{action}」冲突，换一个。",
      "hkRecordingDesc": "按 Esc 取消。要带 Ctrl / ⌘ / Alt，或用 F1-F12。",
      "hkDefaultDesc": "在属性代码编辑器中输入时不会触发。",
      "hkSaveFailed": "无法保存快捷键。",
      "hkMacNote": "Joget 把 ⌘ 当成 Ctrl，所以 ⌘ 和 Ctrl 都可以。焦点在画布或输入框里时也有效。",
      "hkNote": "焦点在画布或输入框里时也有效。",
      "hkGroupCustom": "Skin for Joget DX 加的（可修改）",
      "hkGroupAll": "所有 Builder（工具栏按钮）",
      "hkGroupProcess": "Process Builder 画布",
      "hkGroupComposer": "App Composer 搜索框",
      "hkGroupCode": "属性里的代码编辑器（CodeMirror）",
      "hkSave": "保存",
      "hkUndo": "撤销",
      "hkRedo": "重做",
      "hkRedoMac": "重做（Mac 上要按 Control，⌘⇧Z 不会触发）",
      "hkCopySelected": "复制选中的元素（有复制按钮的 Builder）",
      "hkPasteElements": "粘贴元素",
      "hkCloseNav": "关闭快捷导航；没开时关闭属性面板",
      "hkPan": "平移画布",
      "hkHorizontal": "横向滚动",
      "hkZoom": "放大 / 缩小",
      "hkSuggest": "在搜索建议里上下选",
      "hkApply": "套用选中的建议",
      "hkRemoveFilter": "输入框为空时移除前一个标签筛选",
      "hkFind": "查找 / 替换",
      "hkNext": "下一个（Shift+F3 上一个）",
      "hkCloseFind": "关闭查找栏",
      "hkHelp": "帮助",
      "hkFullscreen": "全屏",
      "hkFont": "放大 / 缩小字号",
      "hkIndent": "缩进（Shift+Tab 取消缩进）",
      "hkDrag": "拖动",
      "hkScroll": "滚轮",
      "hkCopy": "复制",
      "hkPaste": "粘贴"
    }
  };
  const params = new WeakMap();
  const attrParams = new WeakMap();
  const textBindings = [];
  const listeners = [];
  let preference = "system";
  let changed = false;

  function normalize(value) {
    return value === "en" || value === "zh-Hans" ? value : "system";
  }
  function systemLanguage() {
    let lang = "";
    try {
      if (browser.i18n && typeof browser.i18n.getUILanguage === "function") {
        lang = browser.i18n.getUILanguage() || "";
      }
    } catch (e) { /* use navigator.language */ }
    return lang || navigator.language || "en";
  }
  function language() {
    if (preference === "system") return /^zh/i.test(systemLanguage()) ? "zh-Hans" : "en";
    return preference;
  }
  function t(key, values) {
    const dict = language() === "zh-Hans" ? DICT.zh : DICT.en;
    const template = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
    return template.replace(/\{(\w+)\}/g, (match, name) => {
      if (!values || !Object.prototype.hasOwnProperty.call(values, name)) return match;
      const v = values[name];
      if (v && typeof v === "object" && v.i18n) return t(v.i18n, v.values);
      return String(v);
    });
  }
  const ref = (key, values) => ({ i18n: key, values });

  function set(el, key, values) {
    el.setAttribute("data-i18n", key);
    params.set(el, values || null);
    el.textContent = t(key, values);
  }
  function attr(el, name, key, values) {
    el.setAttribute("data-i18n-" + name, key);
    let map = attrParams.get(el);
    if (!map) { map = {}; attrParams.set(el, map); }
    map[name] = values || null;
    el.setAttribute(name, t(key, values));
  }
  function unset(el) {
    el.removeAttribute("data-i18n");
    params.delete(el);
  }
  function text(key, values) {
    // Discard messages removed from the page before adding another.
    for (let i = textBindings.length - 1; i >= 0; i--) {
      if (!textBindings[i].node.isConnected) textBindings.splice(i, 1);
    }
    const node = document.createTextNode(t(key, values));
    textBindings.push({ node, key, values });
    return node;
  }

  function apply() {
    document.documentElement.lang = language();
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const value = t(el.getAttribute("data-i18n"), params.get(el));
      if (el.textContent !== value) el.textContent = value;
    });
    for (const name of ["title", "aria-label"]) {
      document.querySelectorAll("[data-i18n-" + name + "]").forEach((el) => {
        const map = attrParams.get(el);
        el.setAttribute(name, t(el.getAttribute("data-i18n-" + name), map && map[name]));
      });
    }
    for (let i = textBindings.length - 1; i >= 0; i--) {
      const b = textBindings[i];
      if (!b.node.isConnected) textBindings.splice(i, 1);
      else {
        const value = t(b.key, b.values);
        if (b.node.nodeValue !== value) b.node.nodeValue = value;
      }
    }
    document.querySelectorAll("[data-ui-lang]").forEach((select) => { select.value = preference; });
    listeners.forEach((fn) => fn());
  }

  const reportError = (e) => {
    document.dispatchEvent(new CustomEvent("jogetskin:language-error", { detail: e }));
  };
  document.querySelectorAll("[data-ui-lang]").forEach((select) => {
    select.value = preference;
    select.addEventListener("change", () => {
      const value = normalize(select.value);
      browser.storage.local.set({ [KEY]: value }).then(() => {
        preference = value;
        changed = true;
        apply();
      }, (e) => {
        select.value = preference;
        reportError(e);
      });
    });
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[KEY]) {
      changed = true;
      preference = normalize(changes[KEY].newValue);
      apply();
    }
  });

  apply();
  browser.storage.local.get({ [KEY]: "system" }).then((r) => {
    if (!changed) preference = normalize(r && r[KEY]);
  }).catch(reportError).finally(() => {
    apply();
    document.documentElement.setAttribute("data-i18n-ready", "");
  });

  globalThis.JogetSkinI18n = {
    KEY, t, ref, set, attr, unset, text, apply, language,
    subscribe(fn) { listeners.push(fn); },
    hotkey(source) {
      return Object.keys(DICT.zh).find((k) => k.startsWith("hk") && DICT.zh[k] === source) || null;
    }
  };
})();
