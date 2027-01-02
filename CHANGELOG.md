# 更新日志

Joget Skin 的用户可见变更，按版本从新到旧排列。日期为马来西亚时间（Asia/Kuala_Lumpur）。

1.4.1 起可在 [GitHub Pages](https://noowxela.github.io/joget-skin/) 查看本页，也可直接阅读仓库里的这份文件。

## 1.4.11 — 2027-01-02

### 新增
- **Chrome 自托管版（给公司电脑用）**：`release.sh` 会多打一个签名的 `.crx` 放到 GitHub Releases，并在 GitHub Pages 发布 `chrome-updates.xml`。公司 IT 用 `ExtensionInstallForcelist` 策略安装后，Chrome / Edge 会自动更新，不用上架商店。签名私钥放在仓库外（默认 `~/.config/joget-skin/chrome-crx-key.pem`），没有私钥时跳过这一步。设置方法见 docs/19-chrome.md。
- 策略安装的版本和商店版一样，弹窗和设置页不显示「检查更新」。解压安装（含 Mac 双击更新用的 `joget-skin-chrome.zip`）不带 `update_url`，仍显示「检查更新」。

## 1.4.10 — 2027-01-02

### 新增
- **Chrome 版在 Mac 上双击就能更新**：每次发布时，GitHub Releases 会多一个 `joget-skin-chrome.zip`（解压安装用），里面带 `Update Skin for Joget DX.command`。以后更新只要双击它，再到 `chrome://extensions` 点 ↻。不用装 git 或 Node，也不用重新选文件夹。第一次安装和注意事项见 docs/19-chrome.md「Mac：双击更新」。

### 修复
- 签名 Firefox 版时不再把 `store/`（商店宣传图和文字）打进 xpi。

## 1.4.9 — 2026-12-31

### 改进
- Chrome 版可以上架 Chrome Web Store：从商店安装时，弹窗和设置页不再显示「检查更新」，由 Chrome 自动更新。解压安装的版本不变。上架步骤见 docs/19-chrome.md。
- 扩展简介改短到 132 个字符以内（Chrome Web Store 的上限），并注明是非官方扩展。
- 扩展改名为 **Skin for Joget DX**（原名 Joget Skin），说明这是给 Joget 用的非官方工具；Builder 工具栏的菜单按钮改叫「Skin ▾」。已装的扩展会直接更新，设置不受影响。
- 加上 MIT 许可证。

## 1.4.8 — 2026-12-30

### 新增
- 设置页和工具栏弹窗支持简体中文和 English，两处都可以切换语言；默认跟随浏览器界面语言。
- 新增完整设置页，可从工具栏弹窗的齿轮按钮或浏览器扩展管理页打开。与弹窗共享设置，并支持查看和修改快捷键。App Composer 的「显示其他 Builder」设置现在会立即同步。

## 1.4.7 — 2026-12-21

### 新增
- 工具栏弹窗新增「不让 Joget 注册 Service Worker（PWA 缓存）」开关（默认关闭）。Joget 的 PWA Service Worker 会把几乎每个 GET 响应存进浏览器的 Cache Storage，没有上限也不过期，用久了页面会越来越卡（开无痕窗口就不卡）。勾上后：本站已有的 Joget Service Worker 会被注销、缓存被清掉，之后也不会再注册。刷新页面后生效。这个开关不受「启用 Joget Skin」影响；离线功能和推送通知会失效。详见 docs/22-sw-block.md。

## 1.4.6 — 2026-12-12

### 新增
- **拖动调整 Process Builder 的参与者泳道顺序**：每条泳道左上角有个 ↕ 把手，上下拖动、松手就换位置，泳道里的活动跟着走，保存后顺序也跟着变（Joget 自己不能拖泳道）。可撤销 / 重做，拖动中按 Esc 取消。详见 docs/21-lane-reorder.md。

### 修复
- 左侧面板的把手不再浮在 Builder 的 Settings（设置）页中间，只在 Design 视图显示。
- 「Joget Skin ▾」菜单的提示不再盖住菜单项：悬停约 0.6 秒才出现，放在菜单旁边，点击、滚动或移开就消失；Joget 自带的提示也不再拦截鼠标。

## 1.4.5 — 2026-12-03

### 新增
- **Chrome / Edge 版**：同一份源码用 `npm run build:chrome` 生成，在 `chrome://extensions` 打开开发者模式后「加载已解压的扩展程序」安装。Chrome 版不会自动更新。详见 docs/19-chrome.md。
- App Composer 顶部的插件提示（缺少插件 `missingplugin`、需要更新 `updateplugin`）默认隐藏，和 Canvas Controls 一样：在「Joget Skin ▾」菜单里可以再显示，显示时每条右上角有 × 可以关掉，选择会记住。关掉皮肤恢复 Joget 原样。
- 工具栏弹窗：如果浏览器没有给扩展「访问 Joget 网站」的权限（打开 Joget 页面时皮肤不出现，要先点一下扩展按钮才加载），弹窗最上方会提示，并有「一直允许（所有 Joget 网站）」按钮。

### 修复
- 保存提示音有时不响：Process Builder（网址 `.../process/builder`）以前完全不响；从 App Composer 点进 Form / List / UI Builder（Joget 不刷新页面）也不响。现在都会响，保存失败仍然不响。

## 1.4.4 — 2026-11-22

### 新增
- UI / 流程导出前会弹出选项：「包含敏感字段」默认关闭。勾选后，导出的 JSON 会带上密码、密钥等明文（旁边有警告：请妥善保管，不要发给不可信的人）。不勾选时仍按字段名清空。导入时只有文件里带了这些值才会写入。
- UI 导出会打包并在导入时按需创建：表单、列表（Datalist）、Theme Builder、App Resource（logo / 背景图等）、环境变量、i18n 文案。导入确认框里按类型列出清单，默认勾选本地缺少的项；已经存在的会跳过，不会覆盖。
- 环境变量的值只在勾选「包含敏感字段」时写入文件；否则只创建空变量（避免把密钥带出去）。

### 改进
- 界面文案把 Userview 写成「UI」，必要时括号里保留 Userview，例如「本地缺少的其他 UI（Userview）」。代码里的 id / kind 没有改。
- 导入确认框会区分「本地缺少的其他 UI」（来源应用里确实存在、可以复制）和「来源里也没有的 UI 引用」（悬空，不会创建）。

### 修复
- 导出 Expenses Claim 的 `home` 时，不再把 Dashboard 菜单插件（`org.joget.plugin.enterprise.DashboardMenu`）的 `properties.userviewId = dashboard` 误报成缺少的 Userview。这不是指向另一个 UI 的链接。
- 使用 Theme Builder 主题（例如 `org.joget.plugin.enterprise.BuilderTheme.theme_expenses`）时，导入会同时创建 Theme Builder 定义并上传 `#appResource...#` 引用的文件。以前只带上了 userview JSON 里的 theme 属性，目标应用没有这份 Theme Builder，打开后会被冲掉，看起来就像主题没复制过去。

### 说明
- 流程（Run Process 等引用）目前只在确认框里列出，不自动复制定义；需要的话请用流程复制。
- 权限里的用户组 / 组织 / 部门 / 角色，以及本机没有的权限插件，只报告，不会在目标应用里创建。

## 1.4.3 — 2026-11-22

### 新增
- 工具栏弹窗增加「检查更新」：对照 GitHub Pages 上的 `updates.json`，显示已是最新版或有新版本（并链到更新日志）。有新版本时可点「立即更新」。Firefox 目前不能由扩展自己触发安装（没有 `requestUpdateCheck`），会提示到 `about:addons` 检查，或等大约 24 小时自动更新。每天第一次打开弹窗时也会悄悄查一次，只有发现新版本才提示。从 about:debugging 临时加载的扩展不能自动更新。

### 改进
- 工具栏上 Joget Skin 加的按钮收成一个「Joget Skin ▾」菜单（扳手图标）。悬停或点击打开，把鼠标移进菜单不会马上关掉，按 Esc 或再点一次会关。菜单里有：Canvas Controls 开关（只在 Process Builder，并显示当前是已显示还是已隐藏）、快捷键，以及当前 Builder 的导出/导入（流程或 UI）。换 Builder 或关掉皮肤时菜单会跟着变。
- Process Builder 右下角的 Canvas Controls 提示默认隐藏，不再占画布。可在「Joget Skin」菜单里再打开或关掉；选择会记在 localStorage。显示时会把提示移到画布右下角，避免被右侧属性面板挡住。面板上也可以点 × 关掉。关掉皮肤后恢复 Joget 原样。

### 修复
- `release.sh` 发布 GitHub Pages 前会先 fetch `origin/gh-pages`，并以远端分支为基准提交，避免本地 `gh-pages` 过期时 push 被拒绝（non-fast-forward）。

## 1.4.2 — 2026-11-22

### 新增
- Userview Builder（UI 构建器）可以导出当前 UI，并导入到当前 app 成为一个新的 Userview。
- 工具栏在快捷键按钮后面增加「⬇ 导出此 UI」和「⬆ 导入 UI」，只在 UI Builder 出现。
- 导入前会弹出确认框，列出：新的 id / 名称、本地缺少的表单、列表、流程、其他 Userview、插件和环境变量，以及导出时被清空的密码类字段。
- 导入会创建一个新的 Userview 并把定义写入服务器（不会改写当前打开的 UI）。Joget 的 UI 保存接口不能新建 id，所以无法像流程导入那样只改设计器、等你按 Save。若不想保留，请到 App Composer 删除这个新 Userview。
- 导出时按字段名清空敏感值（规则与流程导出相同）；确认框会列出每一个被清空的字段。

### 改进
- 新 Userview 的 id 后缀跟 Joget 复制表单 / 列表一样，是 `_2`、`_3`（已有 `_5` 时下一个是 `_6`）。名称在需要改名时加「 (Copy)」。

### 修复
- Process Builder 在 Save 被「Design is invalid」拦住时，会列出具体是哪个流程、哪个节点、什么原因；导入确认框里也会预先列出。最常见的情况是新建 app 里残留的空流程。

## 1.4.1 — 2026-11-22

第一个可通过 Firefox 自动更新的版本。需要先手动安装这一版的签名 xpi；更早的安装不会自己升上来。代码提交于 2026-11-21，签名并发布于 2026-11-22。

### 新增
- 自托管自动更新：在 `manifest.json` 里加入 `update_url`，指向 `https://noowxela.github.io/joget-skin/updates.json`。装好签名包后，Firefox 大约每 24 小时检查一次；也可以在 `about:addons` 的齿轮菜单里点「检查更新」。
- 一键发版脚本 `release.sh`：unlisted 签名、创建 GitHub Release、发布更新清单和本站页面。
- 项目 GitHub Pages 提供安装说明和本更新日志。

### 改进
- 从 `about:debugging` 临时加载源码文件夹仍然适合开发，但不会走自动更新，Firefox 重启后也要重新加载。

## 1.4.0 — 2026-11-21

### 新增
- Process Builder 可以导出当前流程，并导入到另一个 app。
- 工具栏在快捷键按钮后面增加「⬇ 导出此流程」和「⬆ 导入流程」。
- 导入前会弹出确认框，列出：被改名的参与者、本地缺少的表单和插件、导出时被清空的密码类字段、需要你检查的子流程。
- 导入不会自动保存，检查后请自己按 Save。
- 导出时按字段名清空敏感值；确认框会列出每一个被清空的字段。

### 改进
- 新流程 id 的后缀跟 Joget 自带的 Clone 一样，是 `_2`（例如 `process1_2`），导入结果与克隆一致。
- 如果本地缺表单，Joget 会拒绝保存，需要先把表单复制过来。

## 1.3.10 — 2026-11-20

### 改进
- `Ctrl+[` 同时收起或展开左侧面板和 Quick Nav。

## 1.3.9 — 2026-11-20

### 改进
- Quick Nav 默认完全隐藏，不再靠鼠标悬停打开；用右侧 20×64 的按钮切换，用法与左侧面板按钮类似。
- 「显示其他 Builder」按钮在从 Builder 页面返回 App Composer 之后仍会出现。

## 1.3.8 — 2026-11-20

### 新增
- 左侧面板的把手移到面板外侧。
- Quick Nav 增加右侧边缘把手：悬停打开，点击固定。
- `Ctrl+[` 可在快捷键面板里更改。
- 工具栏和附加组件图标改为狐狸（与 1.3.8 同一天加入）。

## 1.3.7 — 2026-11-20

### 新增
- 快捷键面板：工具栏在 Advanced Tools 后面显示按钮，可查看和修改快捷键。
- 属性面板增加「全部收起 / 全部展开」。
- 为各功能写了模块文档，并用 Playwright 做功能测试。

### 改进
- 「显示其他 Builder」按钮只在 App Composer 出现，进入各个 Builder 后不再显示。
- 左侧面板开关加大。
- Quick Nav 收到右边，给画布让位。
- 画布在左右面板之间居中。
- 属性面板里，简单字段改为标签在左、输入在右；复杂字段仍上下排列。

## 1.3.6 — 2026-11-20

### 改进
- 保存提示音改为在收到保存成功之后再播放，并在点击时预热音频，减少播不出来的情况。
- 音效改为更柔和的三款（柔和叮咚 / 木琴 / 泡泡），可在弹窗里选择并点「试听」。
- 增加 HTMLAudio 回退。

## 1.3.5 — 2026-11-19

### 新增
- 保存成功时可播放提示音（弹窗里开关）。
- 弹窗显示当前版本号。

### 改进
- App Composer 同一时间只让一份 Joget Skin 生效，避免两个副本互相抢、界面闪动。
- 分组折叠状态改为加载一次、在点击时保存。

## 1.3.4 — 2026-11-19

### 修复
- 分组折叠状态更稳定：忽略扩展自己引起的 storage 回声、按 app 分别记忆，重绘时不再丢掉改动。

## 1.3.3 — 2026-11-19

### 新增
- Form Builder 的分组可以折叠或展开，并按 app 记住。
- 开始支持用 `sign.sh` 向 AMO 申请 unlisted 签名。
- 扩展 id 改为 `joget-skin@alexwoon`。

## 1.3.2 — 2026-11-19

### 改进
- App Composer 各列改为更紧凑的单行布局。
- 鼠标悬停条目时显示 item id。

## 1.3.1 — 2026-11-19

### 改进
- Form Builder 分组标题下增加下划线。

## 1.3.0 — 2026-11-19

### 新增
- App Composer 新布局：突出表单、列表、UI、流程四个主要 Builder，其余可用按钮显示或隐藏。
- 表单按数据表分组。
- 弹窗增加主题选择：默认 / Indigo。

## 1.2.0 — 2026-11-19

### 改进
- 去掉全面的视觉换肤；1.1 的视觉主题保留在 `themes/v1.1-indigo` 和 git 标签 `v1.1.0`。
- 默认改为去杂项（declutter）调整。
- 布局改动在这一版还只是占位，尚未落地。

## 1.1.0 — 2026-11-19

### 改进
- 按 Joget DX 9.1.2.2 的真实选择器重写皮肤。
- 最低 Firefox 版本改为 142。
- 增加截图。

## 1.0.0 — 2026-11-05

最早的打包版本。日期来自归档文件 `joget-skin-v0.zip` 的修改时间（manifest 版本为 1.0.0）。git 仓库从 2026-11-19 的「v0 starter」开始，当时版本号已经是 1.0.0。

### 新增
- 可开关的 CSS 皮肤，作用于 Joget 控制台 / Builder 和 userview。
- 工具栏弹窗可启用或关闭皮肤；关闭后立即去掉 `html.joget-skin`。
- 当时的扩展 id 是 `joget-skin@local.dev`，最低 Firefox 版本是 109。
