# 7. 弹窗 popup — `popup.html` + `popup.js`

完整设置页见 [23-settings.md](23-settings.md)；弹窗右上角的齿轮可打开它。

## Joget 相关行为和取舍
- 「立即更新」若运行环境提供 `browser.runtime.requestUpdateCheck`（Chrome 有，**Firefox 到目前仍未实现**，见 Bug 1740508），就调用它：`update_available` 时提示将安装并在 `onUpdateAvailable` 后 `runtime.reload()`；`throttled` / `no_update` 会说明。Firefox 上改为提示到 `about:addons` 点「检查更新」，并可打开附加组件管理页（`tabs.create`，不需要额外权限）。
- 不新增 `host_permissions`：GitHub Pages 对 `updates.json` 返回 `Access-Control-Allow-Origin: *`，弹窗里的 `fetch` 可以直接用。也不新增 `management` 权限；若碰巧能调用 `management.getSelf()` 且 `installType` 是 `development`，或 `requestUpdateCheck` 在清单已有新版本时返回 `no_update`，会提示临时从 about:debugging 加载的扩展不能自动更新。

**依赖 Joget**：无。

**排查**：右键弹窗 → 检查。试听结果写在 `<body data-preview="running soft">`。网络面板应看到对 `updates.json` 的请求（`cache: no-store`）。若一直「检查失败：网络错误」，看是否被离线或扩展页的网络策略拦住（不是缺 host 权限）。

## v1.4.5：「一直允许」权限提示
Firefox MV3 的 `host_permissions` 可能没有被授予（安装时没勾、或在 about:addons →「权限」里被关掉）。这时打开 Joget 页面内容脚本**不会注入**；点一下工具栏按钮只会给**当前这个标签页**临时权限，所以看起来像「要先点弹窗扩展才会加载」。
弹窗打开时用 `permissions.contains({ origins: host_permissions })` 检查，缺权限就在最上方显示黄色提示和「一直允许（所有 Joget 网站）」按钮，点了调用 `permissions.request`，授权后刷新当前标签页。也可以手动：about:addons → Joget Skin →「权限」→ 打开网站访问权限。Chrome 安装时就已授予，一般不会出现这条提示。
