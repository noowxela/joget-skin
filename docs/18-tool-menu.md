# 18. 工具栏「Joget Skin」菜单 — `toolmenu.js`（v1.4.3）

Builder 工具栏里，Joget Skin 以前并排放了快捷键、流程/UI 导出导入、Canvas Controls 几个按钮，占位置。现在收成一个「Joget Skin ▾」按钮（扳手图标，`#jskin-tool-btn`），悬停或点击打开下拉菜单。

## Joget 相关行为和取舍
- 下拉层挂在 `document.body` 上并用 `position: fixed`，避免被 `#top-panel { overflow: hidden }` 裁掉。
- `manifest.json` 把 `toolmenu.js` 放在同一条 `builder*` `content_scripts` 的最前面，好让后面的脚本能找到 `#jskin-tool-menu`；各模块的 `placeGroup()` 找不到菜单时退回原来的工具栏位置。
