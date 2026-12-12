# 18. 工具栏「Joget Skin」菜单 — `toolmenu.js`（v1.4.3）

Builder 工具栏里，Joget Skin 以前并排放了快捷键、流程/UI 导出导入、Canvas Controls 几个按钮，占位置。现在收成一个「Joget Skin ▾」按钮（扳手图标，`#jskin-tool-btn`），悬停或点击打开下拉菜单。

## Joget 相关行为和取舍
- 下拉层挂在 `document.body` 上并用 `position: fixed`，避免被 `#top-panel { overflow: hidden }` 裁掉。
- **提示（tooltip）不挡菜单。** Joget 对 `[title]` 用 jQuery UI tooltip（`builder/builder.js:650-691`）：悬停马上出现，位置是鼠标右下 5px（`:673-677`），也接得住鼠标。菜单是悬停就展开的，所以「Joget Skin」按钮自己的提示正好盖在菜单第一项上，菜单项的提示又盖在下一项上。现在：触发按钮不设 `title`（只留 `aria-label`，文字本来就看得见）；组 / 菜单里的元素在 `mouseover` 的捕获阶段把 `title` 搬进 `data-jskin-tip`，Joget 就看不到；我们自己的提示延迟 600 ms 出现，`pointer-events: none`，放在菜单右侧（放不下就左侧），按下鼠标、滚动、移开、Esc、关菜单都立刻消失。另外 `html.joget-skin .ui-tooltip` 也设成 `pointer-events: none`，Joget 自己的提示不再接鼠标。
- `manifest.json` 把 `toolmenu.js` 放在同一条 `builder*` `content_scripts` 的最前面，好让后面的脚本能找到 `#jskin-tool-menu`；各模块的 `placeGroup()` 找不到菜单时退回原来的工具栏位置。
