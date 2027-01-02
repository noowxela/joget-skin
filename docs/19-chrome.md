# 19. Chrome 版本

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

## 上架 Chrome Web Store

解压安装（上面的做法）Chrome 不会自动更新，自托管的 `.crx` 在 Windows / Mac 上也装不了（企业策略管理的电脑除外）。要让 Chrome 版自动更新，就要上架 Chrome Web Store，设成 **Unlisted**（不公开列出，拿到链接的人才能装）。复制粘贴用的文字、权限理由和隐私声明都在 [`store/listing.md`](../store/listing.md)。

1. 用 Google 账号打开 <https://chrome.google.com/webstore/devconsole>，同意协议、付一次性注册费。建议用专门的邮箱：注册后不能改。
2. `npm run build:chrome`，「New item」上传 `web-ext-artifacts/joget-skin-chrome-<ver>.zip`。
3. 按 `store/listing.md` 填 Store listing、Privacy practices、Distribution（Visibility 选 Unlisted），提交审核（一般一两天）。
4. 通过后把商店链接发给同事；他们装商店版之前，先在 `chrome://extensions` 删掉解压安装的那份，免得两份同时跑（App Composer 会让位，见 [05](05-composer.md)）。
5. 以后发新版：`release.sh` 发完 Firefox 版后，再 `npm run build:chrome`，在后台该扩展的「Package」上传新 zip、提交。`manifest.json` 的版本号必须比商店里的大。

**商店版 / 策略版和解压版的区别**：商店安装时 Chrome 会加上 `update_url`（`https://clients2.google.com/…`），策略安装的 `.crx` 自带我们的 `update_url`（`chrome-updates.xml`）。`popup.js` 看到 manifest 里有 `update_url` 就把 `CHROME_UPDATES_ITSELF` 设为 true，隐藏弹窗和设置页里的「检查更新」（Chrome 自己更新，不再提示去下载 zip）。解压安装没有 `update_url`，保持原来的行为。

**商店限制**：`description` 最多 132 个字符、`name` 最多 75 个，`tests/chrome-build.test.mjs` 会检查。扩展名用「Skin for Joget DX」（1.4.9 起，原名 Joget Skin）：「… for Joget」是说明给哪个产品用，不像官方出品，比较不会被当成冒充。描述里也写明非官方、与 Joget Inc. 无关；不要用 Joget 的 logo。

### 截图

至少 1 张、最多 5 张，**1280×800**，要在真的 Joget 上截（商店要求截图反映实际功能，不能用做出来的图）。建议：
1. App Composer（皮肤开着，左侧面板收起）
2. Form Builder（Indigo 主题，属性面板「全部收起」）
3. Process Builder（泳道 ↕ 把手和「Skin ▾」菜单）
4. UI 导出 / 导入对话框
5. 工具栏弹窗

截法：Chrome 按 F12 → 切换设备工具栏（Ctrl+Shift+M）→ 尺寸选 Responsive、填 1280 × 800 → ⋮ 菜单 →「Capture screenshot」。截图前把客户名、真实数据等敏感内容换掉或换一个测试 app。

## Mac：双击更新（不上架商店、电脑不受管理时）

解压安装的版本 Chrome 不会自己更新，↻ 也只是重新读取文件夹里的文件。为了不用每次都下载、解压，每个 Release 都带一个固定名字的 `joget-skin-chrome.zip`（`scripts/build-chrome-release.mjs` 生成，`release.sh` 上传）：里面是解压安装用的 Chrome 版，再加一个 `Update Skin for Joget DX.command`（源文件是 `scripts/chrome-updater-mac.command`）。名字里没有版本号，所以脚本总是能从 `releases/latest/download/joget-skin-chrome.zip` 拿到最新版。这个包和解压用的 `dist/chrome` 一样，**没有** `update_url`，所以弹窗和设置页仍显示「检查更新」；自托管的 `update_url` 只写进策略安装用的 `.crx`。

### 第一次安装
1. 从 [Releases](https://github.com/noowxela/joget-skin/releases/latest) 下载 `joget-skin-chrome.zip`，解压到一个以后不会删、不会移动的地方，比如「文稿」里的 `Skin for Joget DX` 文件夹。
2. Chrome 打开 `chrome://extensions` → 右上角开「开发者模式」→「加载已解压的扩展程序」→ 选这个文件夹（里面直接有 `manifest.json` 的那一层）。
3. **第一次**双击 `Update Skin for Joget DX.command` 时，macOS 可能会说「无法验证开发者」，因为它是从网上下载的。到「系统设置 → 隐私与安全性」，在下面找到这个文件，点「仍要打开」。之后再双击就不会问了（脚本自己下载的文件不带这个标记）。

### 以后更新
1. 双击文件夹里的 `Update Skin for Joget DX.command`。它会打开「终端」，显示当前版本和最新版本。
2. 显示「已从 x 更新到 y」后，到 `chrome://extensions`，在 Skin for Joget DX 上点 ↻。扩展里的设置会保留（扩展 ID 跟着文件夹路径，路径没变）。

### 脚本做了什么
- 只在它所在的文件夹里有本扩展的 `manifest.json` 时才动手（名字是 Skin for Joget DX 或旧名 Joget Skin），否则什么都不改。
- 用 `curl` 下载、`unzip` 解压到文件夹旁边的临时文件夹，检查里面确实是本扩展，再比较版本；一样就不动。
- 两次改名完成替换：旧文件夹先移开，新文件夹放进原来的位置，成功后才删旧的；第二步失败就把旧的放回去。所以不会留下一半新一半旧的文件夹。文件夹里自己加的文件会被清掉。
- 只用 macOS 自带的 `curl`、`unzip`、`mv`，不需要装别的东西。测试时可以用 `SKIN_UPDATE_URL` 指定别的下载地址。

上架 Chrome Web Store 用的包还是 `npm run build:chrome` 生成的 `joget-skin-chrome-<ver>.zip`，里面没有这个脚本。

## 公司电脑：用策略安装自托管版（不上架商店）

不想上架 Chrome Web Store、电脑又由公司 IT 管理时，可以自己托管：`release.sh` 把签名的 `.crx` 放到 GitHub Releases，把 `chrome-updates.xml` 放到 GitHub Pages；IT 用 `ExtensionInstallForcelist` 策略指向它，Chrome / Edge 就会安装并自动更新。

**限制**：Windows 和 Mac 上，Chrome 只对**受管理的电脑**接受商店以外的扩展（加入公司域、用 MDM 管理，或登记到 Chrome Enterprise Core / Google Admin）。个人电脑就算改了注册表，扩展也会被停用。这种情况用解压安装，或者上架商店。

### 你这边（只做一次）
1. 生成签名私钥：`node scripts/build-crx.mjs --gen-key`。默认写到 `~/.config/joget-skin/chrome-crx-key.pem`（在仓库外，`sign.sh` 打包仓库时不会带上）。也可以用 `CHROME_CRX_KEY` 指定别的位置。
2. **备份这个文件**（比如存进密码管理器）。扩展 ID 是从私钥算出来的：私钥丢了，已经装好的电脑就永远收不到更新，只能换新 ID 重新部署。私钥泄露的话，别人可以冒充你发更新。
3. `node scripts/build-crx.mjs --print-id` 看扩展 ID，把下面的策略值发给 IT。
4. 以后照常 `./release.sh`：有私钥就会多打 `joget-skin-chrome-<ver>.crx`、上传到 Release，然后发布 `chrome-updates.xml`。没有私钥时只会给出警告并跳过。

策略值（`<ID>` 换成第 3 步的扩展 ID）：

```
<ID>;https://noowxela.github.io/joget-skin/chrome-updates.xml
```

### IT 那边
- **Google Admin（Chrome Enterprise Core）**：设备 → Chrome → 应用和扩展程序 → 用户和浏览器 → 右下角 ＋ →「通过自定义网址添加」：扩展 ID 填 `<ID>`，网址填 `https://noowxela.github.io/joget-skin/chrome-updates.xml`，安装策略选「强制安装」。
- **Windows 组策略 / 注册表**（Chrome）：`HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Google\Chrome\ExtensionInstallForcelist`，新建字符串值，名称 `1`，数据是上面的策略值。
- **Edge**：同样的值写到 `HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallForcelist`。
- **Mac**：用 MDM 下发配置描述文件，`com.google.Chrome` 的 `ExtensionInstallForcelist` 数组里放同样的值。

装好后在 `chrome://policy` 能看到这条策略；`chrome://extensions` 里扩展会标明「由贵组织安装」，用户不能移除。Chrome 一般几个小时内会检查一次更新；想马上更新，可以在 `chrome://extensions` 打开开发者模式后点「更新」。

### 注意
- 策略版的扩展 ID 和解压版不同，所以在扩展里存的设置（皮肤开关、主题、提示音、快捷键）要重新设；存在 Joget 网站 localStorage 里的选择（Canvas Controls、插件提示）不受影响。装好策略版后，记得在 `chrome://extensions` 删掉解压安装的那份，免得两份同时运行（见 [05](05-composer.md)）。
- 签名格式是 CRX3，由 `scripts/build-crx.mjs` 用 Node 自带的 crypto 生成，`tests/crx.test.mjs` 会检查格式和签名。和 Chrome 自带的 `--pack-extension` 用同一把私钥打出来的包比对过：头部结构、公钥、扩展 ID 都一样，签名都有效。
- 不要把 `chrome-updates.xml` 和 `.crx` 分开发布：Chrome 看到新版本号就会去下载 `.crx`，所以 `release.sh` 先上传 Release 再推送 Pages。
- `update_url` 只写进签名 `.crx` 里的那份 manifest，不会写进 `dist/chrome` 或 `joget-skin-chrome.zip`。解压安装（含 Mac 双击更新）继续显示「检查更新」。

