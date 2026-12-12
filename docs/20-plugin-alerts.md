# 20. 隐藏 / 显示插件提示（missingplugin / updateplugin）— `pluginalerts.js`

## Joget 相关行为和取舍
- `alert alert-warning error missingplugin`：应用用到但本机没有的插件（App Composer 顶部，Joget 不给关闭按钮）
- `alert alert-warning error updateplugin`：需要更新的插件（App Composer 顶部，Joget 不给关闭按钮）

## 依赖 Joget 的地方
- 选择器 `.alert.missingplugin`、`.alert.updateplugin`（Alex 在 `ri_construct` v4 的 App Composer 上看到的 class）。Joget 改了 class 名，提示就会重新出现，菜单项也会消失。
- 工具栏 `#builderToolbar .advanced-tools-toogle`（和其他菜单项一样）。

## 排查
- 提示还在：DevTools 看 `<html>` 有没有 `joget-skin`、有没有误带 `jskin-pa-on`；看提示元素的 class 是否还是 `missingplugin` / `updateplugin`。
- 想马上恢复默认：Console 里 `localStorage.removeItem("jogetSkinPluginAlerts")` 后刷新。
