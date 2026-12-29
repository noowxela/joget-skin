# 23. 完整设置页 — settings.html + settings.js + settings.css

## 行为和取舍
- manifest 的 options_ui 在新标签页打开设置页，通过 settings.html?section=<id> 选择分区。弹窗里的齿轮按钮调用 runtime.openOptionsPage()，原有快捷控件保留。
- 通用设置、试听和更新直接加载 popup.js；所需元素 id 与 popup.html 保持一致。修改这些共享控件时两个页面都要验证。
- hotkeys.js 在本页只导出 JogetSkinHotkeys，复用快捷键列表、录制规则和 jogetSkinHotkeyLeftPanel，不安装 Builder 页面的 observer。只有扩展添加的快捷键可修改。新增快捷键说明若没有 i18n.js 中的英文翻译，会显示原文。
- 设置页和弹窗共用 i18n.js 的翻译字典。静态文本使用 data-i18n，动态文本使用 JogetSkinI18n.t() / set()。两个页面的语言选项都保存到 browser.storage.local 的 uiLang（system / en / zh-Hans），默认 system；Joget 页面内的内容脚本仍保持原有中文。
- 所有设置继续使用 browser.storage.local。Canvas controls、Quick Nav 固定状态和插件提示保存在各个 Joget 网站的 localStorage，扩展设置页无法直接读取，因此只作说明。
- Chrome 版同样使用 options_ui，构建脚本负责打包设置页及其依赖。

**依赖 Joget**：无。

**排查**：打开 settings.html 检查控制台。若共享控件失效，确认 settings.html 包含 popup.js 需要的全部元素，并且 popup.js、hotkeys.js 在 settings.js 之前加载。
