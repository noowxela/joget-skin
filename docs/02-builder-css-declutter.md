# 2. builder.css：去杂项（declutter）

**依赖 Joget**（9.1.2）
- `.guider` / `#guider_overlay`：Joget 的 guiders.js（`js/guiders/`）生成
- `#composerIcon`：DX 9.1 的 AI composer 按钮（运行时生成，未在 war 静态文件里找到固定行号）
- `#left-panel .components-list`、`.builder-palette-element`：`builder/builder.js` 生成左栏组件列表

**脆弱点**
- 1c 改了拖拽源的高度。如果从左栏拖组件到画布出问题，先把 1c 注释掉。
- Joget 改 class 名后规则会静默失效（不会报错）。

**排查**：DevTools 选中元素，看 Styles 里 `html.joget-skin …` 规则是否命中；没命中就是 Joget 改了选择器。
