# 9. Quick nav 隐藏 + 开关按钮

**依赖 Joget 9.1.2**
| 依赖 | 出处 |
|---|---|
| `#quick-nav-bar` | `WEB-INF/jsp/cbuilder/base.jsp:336`；样式 `builder/builder.css:1970-2010` |
| `body.quick-nav-shown` | `builder/builder.js:4775` |
| `body.quick-nav-position-left`、`#quick-nav-bar.active`（Esc 关闭） | `builder/builder.js:4550-4565` |

**脆弱点**：Joget 的 `transition: 0.35s all` 被改成只过渡 width/visibility；Joget 若改成 transform 动画，展开可能失效。

**排查**：点按钮后看 `<html>` 是否有 `jskin-qn-pinned`、`#quick-nav-bar` 宽度是否 40px；按钮不见 → `body` 上有没有 `quick-nav-shown`。
