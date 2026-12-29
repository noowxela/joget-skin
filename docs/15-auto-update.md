# 15. Firefox 自托管自动更新

## 地址怎么安排

| 用途 | URL |
|---|---|
| 安装说明和更新日志（给人看的页面） | `https://noowxela.github.io/joget-skin/`（另有 `changelog.html`） |
| Firefox 去查的更新清单（`update_url`） | `https://noowxela.github.io/joget-skin/updates.json` |
| 某个版本的签名 xpi（`update_link`） | `https://github.com/noowxela/joget-skin/releases/download/v<ver>/joget-skin-<ver>.xpi` |

`updates.json` 放在 `gh-pages` 分支的根目录，和给人看的 `index.html` / `changelog.html` 放在一起，不会把 `docs/` 或源码发布到 Pages。选 Pages 而不是 `raw.githubusercontent.com` 或 Release 资产来托管清单，是因为这个 URL 稳定、GitHub Pages 会用 HTTPS 并给出合适的 `Content-Type`。发版脚本只会追加或替换当前版本的清单条目，不会改写已发布版本的 `update_hash`。

xpi 放在 GitHub Release 资产里，而不是 Pages 上，免得二进制包和更新清单混在一起。GitHub 的 `/releases/download/...` 会 302 到 `release-assets.githubusercontent.com`（或同类的 `*.githubusercontent.com`）上的 HTTPS 地址。Extension Workshop 的[更新文档](https://extensionworkshop.com/documentation/manage/updating-your-extension/)要求清单本身必须是 HTTPS，并且 `update_link` 必须是 HTTPS（否则就要带 `update_hash`）。文档没有单独写「跟不跟跳转」，但 Firefox 的更新下载会跟随 HTTPS→HTTPS 的跳转；Mozilla 工作人员也说过可以用 GitHub Releases 当 `update_link`。每一条更新都会带 `update_hash`（`sha256:`），文件在跳转之后仍会按哈希校验。

`manifest.json` 里的 `browser_specific_settings.gecko.update_url` 指向上面的 Pages 地址。Firefox 之后一直用**已经装上的那个版本**里的 `update_url` 去检查更新，所以第一个带这个字段的版本必须手动装一次；更早的版本（例如 1.3.10、1.4.0）自己发现不了这份清单。

## 用法

发版用 `./release.sh`（参数、`--dry-run` 见文件头注释）。几个不看脚本容易踩的点：
- 发版前 `CHANGELOG.md` 必须已有这一版的 `## <版本> — YYYY-MM-DD` 标题，否则脚本在改版本、签名之前就退出。
- 清单只追加或替换当前版本的条目，不改已发布版本的 `update_hash`；推 `gh-pages` 时以 `origin/gh-pages` 为基准，避免本地分支过期导致 non-fast-forward。
- 工作区必须干净（忽略未跟踪的 `.amo-upload-uuid` 和 `AGENTS.md`），以免把别的改动一起发出去。

装扩展：

1. 从 [GitHub Releases](https://github.com/noowxela/joget-skin/releases) 下载签好名的 `joget-skin-<ver>.xpi`。
2. Firefox → `about:addons` → 齿轮 → 「从文件安装附加组件」（Install Add-on From File）→ 选这个 xpi。
3. 以后更新：等 Firefox 自己检查，或在同一页点「检查更新」。

临时用 `about:debugging` 从文件夹加载的扩展**不会**走这套自动更新。改完代码要看效果，仍然在 `about:debugging#/runtime/this-firefox` 里点 Reload；要长期安装并自动更新，必须装签名 xpi。

排查自动更新：在 `about:config` 确认 `extensions.update.enabled` 为 `true`。需要的话可以把 `extensions.update.interval` 从 86400 改到 120（秒）以便测试，测完改回去。然后打开「浏览器控制台」（Browser Console），过滤扩展名或 `updates.json`，看有没有报错。

## 弹窗里检查更新

工具栏弹窗的「检查更新」直接 `fetch` Pages 上的 `updates.json`；Firefox 上「立即更新」只能引导到 `about:addons`（`runtime.requestUpdateCheck` 未实现，[Bug 1740508](https://bugzilla.mozilla.org/show_bug.cgi?id=1740508)）。细节见 [07. 弹窗 popup](07-popup.md)。

## Joget 相关行为和取舍
- 这是个人用的 Joget 扩展，源码和签好名的 xpi 会公开放在 GitHub（`noowxela/joget-skin`）。任何人都能下载并解包看到源码，里面没有密钥：AMO 签名用的凭证只放在本机 gitignored 的 `.env` 里。

## 依赖

- Firefox 142+（与 `strict_min_version` 一致）。发行版 Firefox 只接受 Mozilla 签过名的 xpi，所以发版一定要跑 `sign.sh`（`web-ext sign --channel=unlisted`）。
- `sign.sh` 需要仓库根目录有 `.env`，里面是 [AMO API key](https://addons.mozilla.org/developers/addon/api/key/) 的 `AMO_JWT_ISSUER` / `AMO_JWT_SECRET`。先复制 `.env.example` 再填写。不要提交 `.env`。`release.sh` 只检查文件在不在，自己不读它。
- 本机已登录 `gh`，对 `noowxela/joget-skin` 有写权限；git remote `origin` 指向这个仓库。
- `npm run -s lint` 必须带 `--self-hosted`。没有这个标志时，linter 会把 `update_url` 当成 AMO 上架扩展不允许的字段而报错。unlisted / 自托管扩展需要这个字段。

## 容易坏的地方

- 只把源码文件夹临时加载进 Firefox，不会自动更新。必须永久安装签名 xpi。
- 如果 `https://noowxela.github.io/joget-skin/updates.json` 搬走或失效，已装的副本找不到新地址。换 URL 的话，新版本改 `update_url` 之后，旧副本仍会去查旧地址，所以旧地址至少要继续提供一份指向新清单的更新，或者用企业策略覆盖 `update_url`。
- `gh release upload` 在 macOS 上有时会把 `.xpi` 的 `Content-Type` 设成 `application/octet-stream`。自动更新靠签名和 `update_hash`，一般仍可用；若希望在浏览器里点链接就能安装，需要资产类型是 `application/x-xpinstall`。
- 不要把 `.env`、`.amo-upload-uuid`、`AGENTS.md` 加进提交。

## 排查

1. 打开 `https://noowxela.github.io/joget-skin/updates.json`，确认 HTTPS、JSON 合法，且 addon id 是 `joget-skin@alexwoon`。
2. 清单里最新那条的 `version`、`update_link`、`update_hash` 是否和 Release 上的 xpi 一致：`shasum -a 256 joget-skin-<ver>.xpi`，前面加上 `sha256:`。
3. 已装版本 ≥ 1.4.1，并且是从签名 xpi 永久安装的（`about:support` 的扩展表里能看到）。
4. Browser Console 里有没有哈希不符、下载失败或清单解析错误。刚换过 xpi 时，Firefox 可能用到缓存的旧文件，文档建议这时看看下载是否在 0ms 内结束。

### 签名失败

- **`JWT exp (expiration) is too long.`**：web-ext 10.10.0 仍先分别读取两次时间来设置 JWT 的 `iat` 和 `exp`，默认有效期正好是 AMO 允许的上限 300 秒。两次读取之间跨过整秒时，就会变成 301 秒，与电脑时钟是否准确无关。`sign.sh` 现在通过 `scripts/sign-webext.mjs` 调用本地安装的 web-ext，每次请求生成一个有效期 60 秒的 JWT，因此需要先运行 `npm ci`。
- **已签名，但下载失败，或报 `This upload has already been submitted.`**：不要删除已有上传状态，直接重新运行 `./sign.sh`。脚本会先通过 AMO v5 API 查询 `manifest.json` 中的版本；如果已经签名，就校验并下载到 `web-ext-artifacts/amo-signed-<ver>.xpi`。web-ext 签名失败时也会再尝试一次。只有成功取得签名文件后才会删除 `.amo-upload-uuid`；仍在审核或恢复失败时会保留它。要发布修改过的内容，请先提升版本号。
