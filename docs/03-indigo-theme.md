# 3. Indigo 主题 — `themes/indigo/builder.css` + `themes/indigo/userview.css`

**依赖 Joget**
- Builder：`#top-panel`、`#builderIcon`、`#top-panel-main`、`#left-panel .drag-elements`、`#builder_canvas`、`#right-panel .element-properties`、`#quick-nav-bar`（`WEB-INF/jsp/cbuilder/base.jsp`）；`body.default-builder.form/.datalist/.userview/.process`（`builder/builder.js`）。
- Userview：DX9 Universal 主题的 CSS 变量（主题插件在 `WEB-INF/lib/jw-enterprise-plugins-9.1.2.jar`）。

**脆弱点**
- 只做颜色/边框/字体，不动画布、select box、`#lf-container` 的位置大小（拖拽安全）。
- 只适配浅色 Builder；Joget 暗色主题（`body[builder-theme="dark"]`）下请关闭主题。
- 会覆盖每个 app 自己的品牌色。

**排查**：`<html>` 要同时有 `joget-skin` 和 `joget-skin-theme-indigo`。颜色不对时在 DevTools 里看 `--js-*` 变量。
