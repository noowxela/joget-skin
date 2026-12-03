# 19. Chrome 版本

**做什么**：同一份源码同时出 Firefox 版和 Chrome 版。Firefox 版照旧（`release.sh` → AMO 签名 → 自托管更新）。Chrome 版用 `scripts/build-chrome.mjs` 生成，以「加载已解压的扩展程序」的方式安装。

## 生成

```bash
npm run build:chrome            # = node scripts/build-chrome.mjs
node tests/chrome-build.test.mjs
```

输出：

| 路径 | 内容 |
|---|---|
| `dist/chrome/` | Chrome 版扩展文件夹（只含运行需要的文件 + 改写过的 `manifest.json`） |
| `web-ext-artifacts/joget-skin-chrome-<ver>.zip` | 同一个文件夹打成 zip，方便发给别人或放进 GitHub Release |

两个目录都在 `.gitignore` 里，不提交。

## 安装（Chrome / Edge）

1. 把 zip 解压到一个固定的文件夹（以后更新也解压到同一个位置）。
2. 打开 `chrome://extensions`（Edge 是 `edge://extensions`），打开右上角「开发者模式」。
3. 点「加载已解压的扩展程序」，选这个文件夹。
4. 更新：解压新 zip 覆盖原来的文件夹，回到 `chrome://extensions` 点扩展卡片上的「重新加载」，再刷新 Joget 页面。

设置（开关、主题、提示音、快捷键）存在 `chrome.storage.local`，覆盖文件夹并重新加载不会丢；把扩展「移除」再重新加载才会丢。

## 和 Firefox 版的差异

| 地方 | Firefox | Chrome | 怎么处理 |
|---|---|---|---|
| API 命名空间 | `browser.*` | `chrome.*`（MV3 也返回 Promise） | `compat.js` 在每组内容脚本和弹窗里最先加载，把 `browser` 指向 `chrome`。Firefox 里什么也不做 |
| 提示音挂 jQuery | `window.wrappedJSObject` + `exportFunction` | 没有 | Chrome manifest 多一个 `savechime-page.js`，`"world": "MAIN"`，挂 `ajaxSuccess` / `ajaxError` 后用 `jskin:save-result` DOM 事件通知 `savechime.js`。保存成功提示框的备用检测两边都有 |
| `browser_specific_settings.gecko` | 需要（id、`update_url`） | 会警告 | 生成时删掉 |
| `content_scripts[].css_origin` | 支持 | 不认识 | 生成时删掉（Chrome 本来就按 author 样式注入） |
| `web_accessible_resources[].matches` | `*://*/jw/*` | 路径只能是 `/*` | 生成时改成 `*://*/*` |
| 自动更新 | `updates.json` + 签名 xpi | 解压安装不会自动更新 | 弹窗照样对比 `updates.json` 的版本号；在 Chrome 里「立即更新」会给出下载页和 `chrome://extensions` 两个按钮 |
| 最低版本 | Firefox 142 | Chrome 111（`world: "MAIN"`） | `minimum_chrome_version` |

`JogetSkinIsChrome`（`compat.js` 设置）判断依据是 manifest 里没有 `gecko`，所以只有生成出来的 Chrome 版是 `true`。

## 为什么不是 Chrome 网上应用店 / 自托管 crx

- Windows 和 macOS 上的 Chrome 只允许从网上应用店安装 crx，自托管的 crx 要靠企业策略（`ExtensionInstallForcelist`）才能装。
- 上架网上应用店（可以选「不公开」只给有链接的人）要一次性 5 美元开发者注册费，每个版本要审核，之后能自动更新。
- 目前只是个人 / 少数同事用，先走解压安装；以后要上架，只需要把 `dist/chrome` 的 zip 上传。

## 验证过的

本机 Chrome for Testing 158，`--load-extension=dist/chrome`，对一个模拟的 Joget builder 页面：皮肤 class、MAIN world 保存钩子、保存成功响 / 失败不响、弹窗开关和 Indigo 主题即时生效、页面和弹窗没有 JS 错误。**还没在真的 Joget 上跑过**：`tests/run.mjs` 目前是把文件注入到 Chromium 里测的，不经过 Chrome 的扩展加载。

## 排查

- `chrome://extensions` → 本扩展卡片上的「错误」按钮：manifest 警告、内容脚本报错都在这里。
- 页面 DevTools → Console，过滤 `joget-skin`；提示音没响时看有没有 `no wrappedJSObject — using page hook event` 和 `success via save response`。`<html data-jskin-save-hook="page">` 表示 MAIN world 钩子已挂上。
