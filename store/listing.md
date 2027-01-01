# Chrome Web Store 上架资料（复制粘贴用）

上传包：`npm run build:chrome` 生成的 `web-ext-artifacts/joget-skin-chrome-<ver>.zip`（直接上传，不用解压）。步骤和注意事项见 [docs/19-chrome.md](../docs/19-chrome.md#上架-chrome-web-store)。

## Store listing（商店信息）

**Name / 名称**（来自 manifest，不能在后台改）：`Skin for Joget DX`

**Summary / 简介**（来自 manifest `description`，≤ 132 字符）：
Unofficial tweaks for Joget DX 9 builders and userviews: cleaner layout, Indigo theme, save chime, process and UI copy.

**Category / 类别**：Developer Tools

**Language / 语言**：English（下面也给了中文版，可以在后台加一个「中文（简体）」本地化）

**Description（English）**

```
Skin for Joget DX is an unofficial helper for people who build apps on Joget DX 9. It only runs on Joget's builder pages (/jw/web/console/...) and userview pages (/jw/web/userview/...) and does nothing on other websites.

What it does
• Cleaner builders: tidies the App Composer and the Form, List, UI and Process builders. The left panel and Quick Nav fold away (Ctrl+[ by default), the canvas stays centred, and property panels get "collapse all / expand all".
• Optional Indigo theme for the builders and userview pages.
• Save chime: a short sound when a save succeeds, so you know it went through.
• Process copy: export one process from the Process Builder and import it into another app.
• UI copy: export a whole UI (userview) with the forms, lists, theme, resources, environment variables and i18n it needs, and import it into another app. Passwords and keys are left out unless you tick the option to include them.
• Drag to reorder participant swim lanes in the Process Builder.
• Less noise: Canvas Controls and the missing-plugin / update-plugin alerts are hidden by default and can be shown again from the "Skin ▾" menu.
• Optional: stop Joget's PWA service workers in this browser and clear their cache, which can grow without limit and slow pages down.

Everything can be switched off from the toolbar popup, and the whole page returns to Joget's original look. The extension collects no data and sends nothing anywhere: settings stay in your browser, and export/import talks only to the Joget server you are already signed in to.

Skin for Joget DX is a free, open-source (MIT) personal project and is not affiliated with or endorsed by Joget Inc. "Joget" is a trademark of its owner.
Source code: https://github.com/noowxela/joget-skin
```

**Description（简体中文）**

```
Skin for Joget DX 是给 Joget DX 9 开发者用的非官方辅助扩展。只在 Joget 的 Builder 页面（/jw/web/console/...）和 userview 页面（/jw/web/userview/...）运行，其他网站上什么也不做。

功能
• 整理 Builder：App Composer 和 Form / List / UI / Process Builder 更清爽；左侧面板和 Quick Nav 可收起（默认 Ctrl+[），画布居中，属性面板可「全部收起 / 全部展开」。
• 可选 Indigo 主题（Builder 和 userview 页面）。
• 保存提示音：保存成功时响一声。
• 单流程复制：从 Process Builder 导出一个流程，导入到另一个 app。
• UI 复制：导出整个 UI（userview）以及它用到的表单、列表、主题、资源、环境变量和 i18n，再导入到另一个 app。密码和密钥默认不导出。
• Process Builder 里拖动调整参与者泳道顺序。
• 减少干扰：Canvas Controls 和缺少插件 / 需要更新插件的提示默认隐藏，可在「Skin ▾」菜单里重新显示。
• 可选：在这个浏览器里停用 Joget 的 PWA Service Worker 并清掉它的缓存（这个缓存没有上限，用久了会让页面变卡）。

所有功能都可以在工具栏弹窗里关掉，页面会恢复 Joget 原样。扩展不收集任何数据，也不向任何地方发送数据：设置只存在你的浏览器里，导出 / 导入只和你已经登录的 Joget 服务器通信。

Skin for Joget DX 是免费开源（MIT）的个人项目，与 Joget Inc. 没有关联，也未获其认可。「Joget」是其所有者的商标。
源代码：https://github.com/noowxela/joget-skin
```

**Graphic assets / 图片**
- Store icon 128×128：`icons/fox-128.png`
- Small promo tile 440×280（必填）：`store/promo-small-440x280.png`
- Screenshots 1280×800（至少 1 张，最多 5 张）：要在真的 Joget 上截，见 docs/19-chrome.md「截图」。

## Privacy practices（隐私权规范）

**Single purpose / 单一用途**

```
Improve the Joget DX 9 low-code builder and userview pages for app developers: layout and theme tweaks, a save confirmation sound, and tools to copy processes and UIs between Joget apps.
```

**Permission justification / 权限理由**

- `storage`：
```
Saves the user's own settings (skin on/off, theme, save sound, hotkeys, which hidden items to show) in chrome.storage.local. Nothing is synced or sent anywhere.
```
- Host permissions（`*://*/jw/web/console/*`, `*://*/jw/web/userview/*`, `*://*/jw/web/embed/userview/*`）：
```
Joget is self-hosted, so each company runs it on its own domain; the extension cannot know the domain in advance. The match patterns are limited to Joget's own URL paths (/jw/web/console/ for the builders and /jw/web/userview/ for app pages), so content scripts only run on Joget pages. They change the page's look, play the save sound, and call the same Joget server's own APIs for the export/import features the user starts.
```

**Remote code / 远程代码**：No, I am not using remote code.（所有脚本都在扩展包里；`web_accessible_resources` 里的页面脚本也来自扩展包。）

**Data usage / 数据使用**：全部不勾（不收集个人身份信息、健康、财务、认证信息、个人通信、位置、浏览记录、用户活动、网站内容）。然后勾选三项声明：
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL**：不收集数据时可以不填。审核要求填时，用 `https://github.com/noowxela/joget-skin/blob/main/store/listing.md#privacy-practices隐私权规范`。

## Distribution（发布）

- **Visibility / 公开范围**：Unlisted（不公开列出，拿到链接的人才能装）
- **Regions / 地区**：All regions
- **Pricing / 价格**：Free

## Test instructions（给审核员，可选）

```
The extension only activates on a Joget DX 9 server (self-hosted). A local Joget DX 9 can be started from Joget's official Docker image (see joget.org); it usually runs at http://localhost:8080/jw. Sign in as admin, open an app in App Composer and any builder: the left panel can be folded with Ctrl+[, and the "Skin ▾" menu appears in the builder toolbar. Toggle the skin from the toolbar popup.
```
