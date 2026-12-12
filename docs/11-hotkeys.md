# 11. 快捷键按钮

**快捷键清单和出处（Joget 9.1.2）**
| 快捷键 | 作用 | 出处 |
|---|---|---|
| Ctrl/⌘+S | 保存 | `WEB-INF/jsp/cbuilder/base.jsp:110`（`data-cbuilder-shortcut="ctrl+s"`） |
| Ctrl/⌘+Z | 撤销 | `base.jsp:175` |
| Ctrl+Shift+Z | 重做（Mac 要按 Control；⌘⇧Z 不触发，已实测） | `base.jsp:179` |
| Ctrl/⌘+C | 复制选中的元素 | `base.jsp:185` |
| Ctrl/⌘+V | 粘贴元素 | `base.jsp:189` |
| Esc | 关闭 quick nav 菜单；没开时关闭属性面板 | `builder/builder.js:4557-4565` |
| Shift+拖动 | Process Builder 平移画布 | `pbuilder/js/pbuilder.js:2066-2068` |
| Shift+滚轮 | Process Builder 横向滚动 | `pbuilder/js/pbuilder.js:2116-2119` |
| Ctrl+滚轮 | Process Builder 放大/缩小 | `WEB-INF/classes/pbuilder.properties:216`（画布提示文字） |
| ↑ / ↓、Enter | App Composer 搜索建议上下选、套用 | `js/abuilder.core.js:222-233` |
| Backspace | App Composer 搜索框为空时移除标签筛选 | `js/abuilder.core.js:447, 635` |
| Ctrl/⌘+F、F3/Shift+F3、Esc | 代码编辑器查找替换、下一个/上一个、关闭查找栏 | `js/codemirror6/codemirror6.js:263-265` |
| F1 / F12 | 代码编辑器帮助 / 全屏 | `codemirror6.js:277-283` |
| Ctrl/⌘ + = / − | 代码编辑器字号 | `codemirror6.js:284-296` |
| Tab / Shift+Tab | 代码编辑器缩进 | `codemirror6.js:261` |

说明：
- 快捷键由 `CustomBuilder.initBuilderActions()` 用 jQuery.hotkeys 绑定（`builder/builder.js:981-1041`），同时绑在主页面和画布 iframe 上；`filterInputAcceptingElements/filterTextInputs = false`（同一函数内，`builder/builder.js:986-987`），所以在输入框里也生效。
- ⌘ 当 Ctrl：`builder/jquery.hotkeys.js:169-170`。它把修饰键拼成 `shift+ctrl+z`，和绑定的 `ctrl+shift+z` 对不上，所以 ⌘⇧Z 不能重做。
- 没列入：`fbuilder/dbuilder/ubuilder.properties` 里的 “Redo (Ctrl+Y)”、“Preview (Ctrl+P)” 是旧版 `js/cbuilder.core.js:144-170` 的，DX9 的 `base.jsp` 不加载它。Process Builder 的 LogicFlow 没有开 keyboard 插件（`pbuilder.js:240-265`）。

**Joget 相关行为和取舍**
- 录键时 `<html>` 上有 `data-jskin-hk-recording`，`edgetoggles.js` 这时不响应，Joget 也收不到（拦在 capture 阶段）。

**依赖 Joget**：`#builderToolbar .advanced-tools-toogle`（`base.jsp:115, 128`），画布 iframe `#builder_canvas iframe`（同源 `/jw/builder/blank.jsp`），按钮外观用 Joget 的 `btn-group toolbar-group me-3` + `btn btn-light` + Line Awesome 图标 `las la-keyboard`。

**脆弱点**
- 清单是写死的；Joget 升级加了新快捷键要手动更新 `GROUPS`（重新 grep `data-cbuilder-shortcut`、`keydown`）。
- 面板打开时会拦截 Esc（只拦这一次，用来关闭面板，防止 Joget 同时关掉属性面板）；面板关着时不监听任何按键。

**排查**：按钮不见 → `document.querySelector("#builderToolbar .advanced-tools-toogle")`；URL 是否匹配 `hotkeys.js` 的 `PAGE_RE`。

v1.4.3 起，工具栏上的快捷键按钮改由 [18. 工具栏「Joget Skin」菜单](18-tool-menu.md) 托管，id 仍是 `#jskin-hotkeys-btn`。
