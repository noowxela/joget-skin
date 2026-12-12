# 1. content.js：皮肤开关和主题 class

**依赖 Joget**：几乎没有。只依赖 URL 前缀 `/jw/web/console/`、`/jw/web/userview/`、`/jw/web/embed/userview/`（`manifest.json`）。Joget 换了 context path（不是 `/jw`）就要改 manifest 的 `matches`。

**脆弱点**
- `run_at: document_start` + `all_frames: true`：画布 iframe `/jw/builder/blank.jsp` 不在 matches 里，所以画布内容不受影响（刻意的）。
- class 是异步加（等 storage 读完），页面最开始几十毫秒可能是原样。

**排查**
- `<html>` 没有 `joget-skin`：看 `about:debugging` 里扩展是否启用、URL 是否匹配；Console 执行 `browser.storage.local.get()`（扩展的检查窗口）看 `jogetSkinEnabled`。
