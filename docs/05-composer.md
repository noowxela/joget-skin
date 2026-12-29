# 5. composer.js：App Composer 整理

页面：`/jw/web/console/app/{appId}/{version}/builders`。脚本 `composer.js`，样式在 `builder.css` 的 App Composer 一节。

## Joget 相关行为和取舍
- 「显示其他 Builder」（jogetSkinComposerShowOthers）监听 browser.storage.onChanged，完整设置页修改后会立即生效。各 app 的折叠分组仍只在启动时读取。
- **Form 按表名分组**（`group()`）：把 Form Builder 列表的 `<li.item>` 按 `.item-sublabel`（表名）分组，插入 `li.jskin-group-header`。只移动原节点，不复制，Joget 的点击和悬停事件保持有效。没有表名的放在最后（「（无表名）」）。
- **单页跳转清理**（`leaveComposer()`，popstate + URL 轮询）：Joget 用 pushState 从 App Composer 进入 Builder 时页面不重载，所以每 500ms 检查一次 `location.pathname`，离开 `/builders` 就移除按钮、标题按钮和 `<html>` 上的 class，回来再加。

## 依赖 Joget 9.1.2
| 依赖 | 出处 |
|---|---|
| URL `/web/console/app/<id>/<ver>/builders` | `WEB-INF/jsp/console/apps/builders.jsp` |
| `#builderToolbar`、`.advanced-tools-toogle`（Joget 原拼写） | `WEB-INF/jsp/cbuilder/base.jsp:115, 128` |
| `#builders > .builder-type.builder-form/.builder-datalist/.builder-userview/.builder-process`，`.ul-wrapper > ul > li.item > a.item-link > .item-sublabel` | `js/abuilder.core.js:501`（列表生成，`.item-sublabel`） |
| `AppBuilder.resizeBuilders`（窗口 resize 时重算行高，`relayout()` 触发 resize） | `js/abuilder.core.js:462, 472, 713, 716` |
| 搜索框 `#builder_canvas .search-container > input`、`.sub-search`、`body.show-usages-mode` | `js/abuilder.core.js:161-245` |

## 脆弱点
- Joget 改列表结构（`.ul-wrapper`、`.item-sublabel`）→ 分组消失但不报错。
- `MutationObserver` 盯整个 body；如果 Joget 不停重绘，会触发防死循环让位（Console 有 warn）。
- 让位提示出现但你只装了一份 → 看 `<html data-jskin-composer-owner>`，可能是页面没刷新、旧脚本还在。

## 排查
- 按钮不见：`document.querySelector("#builderToolbar .advanced-tools-toogle")` 是否存在；`<html>` 是否有 `jskin-composer`。
- 分组不见：`document.querySelector("#builders > .builder-type.builder-form .ul-wrapper > ul")`。

**v1.3.9**：`composer.js` 也注入到 `app/*/builder*` 页面（manifest），因为从 Builder 切回 App Composer 时 Joget 不整页刷新；在 Builder 页面上 `run()` 只做 `leaveComposer()`，按钮不会出现。
