# 20. 隐藏 / 显示插件提示（missingplugin / updateplugin）

**做什么**：App Composer（`/jw/web/console/app/{appId}/{ver}/builders`）顶部 Joget 会显示两种黄色提示，而且没有关闭按钮：

| class | 内容 |
|---|---|
| `alert alert-warning error missingplugin` | 应用用到但本机没有的插件 |
| `alert alert-warning error updateplugin` | 需要更新的插件 |

和 [17. Canvas Controls](17-canvas-controls.md) 一样：皮肤开着时**默认隐藏**；在工具栏「Joget Skin ▾」菜单里点「插件提示（N 条，已隐藏）」可以再显示；显示时每条右上角有 ×，点了就再隐藏。选择记在 `localStorage.jogetSkinPluginAlerts`（`"1"` 显示，`"0"` / 没有 = 隐藏）。关掉皮肤恢复 Joget 原样。

## 文件
| 文件 | 作用 |
|---|---|
| `pluginalerts.js` | 菜单项、×、`html.jskin-pa-on` class；页面上没有这两种提示时不放菜单项 |
| `builder.css`「v1.4.5 plugin warning banners」 | `html.joget-skin:not(.jskin-pa-on):has(#builderToolbar)` 下隐藏两种提示（只在有工具栏、能从菜单打开的页面隐藏），以及 × 的样式 |
| `toolmenu.js` | `MENU_ORDER` 里加了 `jskin-pa-group`（排在 Canvas Controls 后面） |

## 依赖 Joget 的地方
- 选择器 `.alert.missingplugin`、`.alert.updateplugin`（Alex 在 `ri_construct` v4 的 App Composer 上看到的 class）。Joget 改了 class 名，提示就会重新出现，菜单项也会消失。
- 工具栏 `#builderToolbar .advanced-tools-toogle`（和其他菜单项一样）。

## 排查
- 提示还在：DevTools 看 `<html>` 有没有 `joget-skin`、有没有误带 `jskin-pa-on`；看提示元素的 class 是否还是 `missingplugin` / `updateplugin`。
- 想马上恢复默认：Console 里 `localStorage.removeItem("jogetSkinPluginAlerts")` 后刷新。
