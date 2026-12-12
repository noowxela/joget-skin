# 6. 保存提示音：savechime.js + chime-sound.js

**依赖 Joget 9.1.2**
| 依赖 | 出处 |
|---|---|
| URL `/web/console/app/<id>/<ver>/<type>/builder/<id>`（注意：Process Builder 是 `/process/builder#…`，没有尾部 `/`，**不匹配**，所以流程 Builder 里没有提示音） | `manifest.json` / `savechime.js` 的 `onBuilder()` |
| `#save-btn` | `WEB-INF/jsp/cbuilder/base.jsp:110` |
| `CustomBuilder.saveUrl` | `builder/builder.js:8`（默认 ''），`:370`、`:417` 赋值 |
| 全局 `jQuery`（`ajaxSuccess` / `ajaxError`） | `wro/jds.min.js`（base.jsp:351） |
| `#builder-message` 和 `CustomBuilder.showMessage()` 生成的 `.toast.toast-<type>` | `base.jsp:338`，`builder/builder.js:1886-1925` |

**脆弱点**
- `wrappedJSObject` 只在 Firefox 内容脚本里有；Chrome 测试环境只能测检测 2。
- Joget 改了保存 URL 的赋值方式或 toast class → 检测失效，不会报错。
- macOS 蓝牙耳机冷启动会有几百毫秒延迟（已用 keepWarm 缓解）。

**排查**：Console 开 Verbose，过滤 `[joget-skin] chime:`，按顺序应看到 `hooked save response` → `armed (…)` → `success via …` → `played (…)`。没有 `hooked` → 页面 jQuery 没找到；有 `armed` 没 `success` → 看 Network 里保存请求的 URL 是否等于 `CustomBuilder.saveUrl`。

## v1.4.5 修复：有时不响
- 以前 manifest 只在 `.../builder/*` 注入，脚本一加载就检查路径不符就退出。结果：
  - **Process Builder**（`.../process/builder`，后面没有 id）完全不响。
  - 从 App Composer（`/builders`）点进某个 builder 时 Joget 不刷新页面，脚本当初没装上，**也不响**；只有直接打开或刷新 builder 页面才会响。
- 现在：注入到所有 `builder*` 页面，路径在保存时才判断（`active()` 里的 `onBuilder()`）；挂 jQuery 的重试不再 15 秒就放弃（从 App Composer 进去时 `CustomBuilder` 会晚出现）。
