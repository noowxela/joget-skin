# Skin for Joget DX

（原名 Joget Skin；仓库名、gecko id `joget-skin@alexwoon` 和设置都没变。非官方的个人项目，与 Joget Inc. 无关。）

给 [Joget](https://www.joget.org/) DX 9 用的 Firefox 扩展（个人项目）：整理 Builder / userview 界面、可选 Indigo 主题、保存提示音，以及 Process Builder 的单流程导出/导入、Userview Builder 的 UI 导出/导入，并默认收起 Process Builder 右下角的 Canvas Controls。这些操作收在 Builder 工具栏的「Skin ▾」菜单里。

- Firefox 142+，gecko id `joget-skin@alexwoon`
- 不在 AMO 公开目录上架。签名包以 unlisted 方式分发，用 Firefox 自托管更新（见 [docs/15-auto-update.md](docs/15-auto-update.md)）
- 安装说明和更新日志：<https://noowxela.github.io/joget-skin/>（原文 [CHANGELOG.md](CHANGELOG.md)）

## 安装

1. 打开 [Releases](https://github.com/noowxela/joget-skin/releases)，下载签好名的 `joget-skin-<ver>.xpi`。
2. 在 Firefox 打开 `about:addons` → 齿轮菜单 → 「从文件安装附加组件」，选这个文件。
3. 以后 Firefox 会自己检查更新（大约每 24 小时）。也可以在同一页再点一次齿轮 → 「检查更新」，或打开工具栏弹窗点「检查更新」。

第一个带自动更新的版本是 **1.4.1**。更早的安装不会自己升上来，需要按上面的步骤再装一次。

临时从源码文件夹加载（`about:debugging` → 「临时载入附加组件」）适合开发，**不会**自动更新，Firefox 重启后也要重新加载。

完整设置页支持简体中文和 English，默认跟随浏览器界面语言；可在设置页的「通用」分区或弹窗底部切换。完整设置页可通过工具栏弹窗右上角的齿轮，或浏览器扩展管理页中的选项打开，见 [docs/23-settings.md](docs/23-settings.md)。

## Chrome / Edge 版

同一份源码可以生成 Chrome 版：`npm run build:chrome`，输出 `dist/chrome/` 和 `web-ext-artifacts/joget-skin-chrome-<ver>.zip`。在 `chrome://extensions` 打开「开发者模式」→「加载已解压的扩展程序」选解压后的文件夹。Chrome 版不会自动更新。详见 [docs/19-chrome.md](docs/19-chrome.md)。

## 开发

```bash
npm ci                                    # Node 24（.nvmrc）；web-ext 已固定版本
npm test                                  # 不需要 Joget：生成器单元测试 + 仓库约定检查（CI 跑这个）
npm run lint                              # web-ext lint --self-hosted
npm run build:chrome                      # 生成 Chrome 版
npm run test:e2e -- <关键词>              # 针对本机 Joget 的功能测试，见 tests/README.md
./release.sh --dry-run                    # 演练发版，不访问 AMO / GitHub
```

功能说明在 [`docs/README.md`](docs/README.md)。发版流程在 [`docs/15-auto-update.md`](docs/15-auto-update.md)。签名用 `sign.sh`（需要本机 `.env` 里的 AMO API 凭证；不要提交这个文件）。

## For agents

- **Where things are:** feature docs are `docs/NN-*.md`, indexed by `docs/README.md` (Joget compatibility, troubleshooting). Docs hold only what the code can't tell you (Joget dependencies, Joget behaviour and trade-offs, fragile points, troubleshooting); what a feature does, its files and storage keys are read from the code and `manifest.json`. Test conventions are in `tests/README.md`. User-visible changes go in `CHANGELOG.md`.
- **Run before finishing:** `npm test` and `npm run lint` (Node 24). `npm run test:e2e` needs a live Joget at `localhost:8080` and creates/deletes a userview and a temp app; run it only when asked.
- **Invariants** (the first three are enforced by `tests/repo-hygiene.test.mjs`; if it fails, fix the doc or code, don't loosen the test):
  - Every CSS rule lives under `html.joget-skin` (or `html:not(.joget-skin)` to hide our own UI); removing that class must switch the whole skin off.
  - `manifest.json` and `package.json` versions match; `docs/` is numbered without gaps and every doc is linked from `docs/README.md`; every file `manifest.json` ships is named in a doc (usually its feature doc's title).
  - Docs cite our own code by function/symbol, never by line number. Line numbers are allowed only for Joget's own sources (`jw.war` 9.1.2), written with a directory, e.g. `builder/builder.js:1013`.
  - The Joget-specific parts of the docs (dependencies, fragile points, troubleshooting) are hard-won domain knowledge: keep them when editing, and re-verify them after a Joget upgrade.
- **Never** commit or read `.env`, `.amo-upload-uuid` or `AGENTS.md`. Releases go through `release.sh` only (it needs a clean tree and a `CHANGELOG.md` entry for the version); don't push tags or `gh-pages` by hand.

## Rules

This repo keeps agent notes here instead of `AGENTS.md` (see "Never" above).

| Rule | Enforced by |
| --- | --- |
| `manifest.json` and `package.json` versions match; the newest `CHANGELOG.md` entry is the manifest version; docs stay numbered, linked and free of own-file line numbers; CSS stays scoped under `html.joget-skin`. | `npm test` (`tests/repo-hygiene.test.mjs`, `tests/pages.test.mjs`) in `.github/workflows/ci.yml` |
| The extension passes `web-ext lint`. | `npm run lint` in `.github/workflows/ci.yml` |
| The Chrome build contains every file its manifest references, drops `browser_specific_settings` and `css_origin`, and has the same version. | `npm run build:chrome` + `node scripts/check-chrome-build.mjs` in `.github/workflows/ci.yml` |
| Changes to content scripts or the toolbar menu are proven in real Firefox with evidence. | `.cursor/skills/verify-joget-skin/SKILL.md` |

## 许可证

[MIT](LICENSE)
