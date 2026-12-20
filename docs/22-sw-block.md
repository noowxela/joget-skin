# 22. 不让 Joget 注册 Service Worker（PWA 缓存）— `swblock.js` + `swblock-page.js`（v1.4.7）

弹窗里的开关（storage `jogetSkinBlockSw`，默认关）。打开后，在 Joget 的 console / userview 页面：不让 Joget 注册 Service Worker，并注销本站已有的 Service Worker、删掉本站的 Cache Storage。只影响装了 Joget Skin 的这个浏览器；其他用户要在服务器上处理（见下面「服务器端」）。

## Joget 相关行为和取舍
- **为什么会卡**（9.1 源码，jw-community `9.1-RELEASE`）：打开一个开着 PWA 的 UI，`pwa.js` 的 `PwaUtil.register` 会注册两个 Service Worker：
  - `basesw.js`，scope `/jw/`。网址带 `/web/console/`、`/web/json/console/`、`/web/presence`、`/web/userview` 的请求直接放过；其余请求（包括 Builder 页面加载的 JS / JSON）走网络后，GET 响应全部 `cache.put` 进 `jw-cache-7.0.0`。
  - 每个 UI 自己的 `…/<appId>/<userviewId>/<key>/serviceworker`（`themes/universal/sw.js` 模板），scope `/jw/web/userview/<appId>/<userviewId>`。这个 UI 页面发出的所有 GET 响应（除了 `currentUsername` 等三个）都 `cache.put` 进 `<appId>-<userviewId>-7.0.0`。每次打开页面还会按 `cacheUrls` 预缓存。
  - 两个都没有条数上限、没有过期，只有 Service Worker 脚本变了（升级 Joget、改了 UI 主题设置导致 `themeHash` 变）才在 `install` 时整个删掉。网址参数不同就多一条，所以用久了缓存只会越来越大。无痕窗口是全新存储，所以不卡。
- **为什么 Joget 自己的开关不够**：UI Builder → Properties → Theme → PWA Settings 的「Disable Progressive Web App (PWA) Support」（`disablePwa`）只让页面不再调用 `PwaUtil.register`。`UniversalTheme.getServiceWorker` 不看 `disablePwa`，`…/serviceworker` 仍返回同一个会缓存的脚本，所以已经装好的 Service Worker 会留在浏览器里。而且只要还有一个 UI 没关 PWA，打开它就会把 `basesw.js` 再装回来。
- **怎么挡**：`swblock.js` 在 `document_start` 读 storage，开着就用 `<script src>` 注入 `swblock-page.js`（`web_accessible_resources`，和 [21](21-lane-reorder.md) 一样，Firefox / Chrome 通用）。页面脚本把 `ServiceWorkerContainer.prototype.register` 换成直接 reject（`pwa.js` 本来就处理注册失败），然后 `getRegistrations()` 全部 `unregister()`、`caches.keys()` 全部删掉（这个网站上只有 Joget 用 Cache Storage）。`PwaUtil.register` 要等 document ready 和 `indexedDBinit`，所以异步读 storage 来得及。
- 已经被旧 Service Worker 控制的页面，注销后要刷新一次才脱离控制。弹窗里打开开关会立即清理当前页；关掉开关要到下次加载才恢复（不会撤销已替换的 `register`）。
- 不受「启用 Joget Skin」影响：这是性能设置，不是界面样式。
- **代价**：离线访问、离线提交表单、Web Push 通知都不能用。IndexedDB 不删：离线提交还没同步的表单留在 `joget_<appId>-<userviewId>` 的 `offline_post` 里，但没有 Service Worker 就不会自动同步；要用的话先关掉开关、联网同步完再开。

## 依赖 Joget 9.1
| 依赖 | 出处（jw-community `9.1-RELEASE`） |
|---|---|
| `PwaUtil.register` 调用 `navigator.serviceWorker.register`（先 `registerBaseServiceWorker`） | `wflow-consoleweb/src/main/webapp/pwa.js` |
| `basesw.js`，scope `/jw/`，缓存名 `jw-cache-7.0.0` | `wflow-consoleweb/src/main/webapp/basesw.js` |
| UI Service Worker 模板，缓存名 `<appId>-<userviewId>-7.0.0` | `wflow-core/src/main/resources/resources/themes/universal/sw.js` |
| `disablePwa` 只控制是否输出注册代码 | `wflow-core/src/main/java/org/joget/plugin/enterprise/UniversalTheme.java`（`getInternalJsCssLib`、`getServiceWorker`） |

**脆弱点**：Joget 改成在 HTML 里内联注册、或在 `document_start` 之前就注册，开关会挡不住（Console 里不会有 `blocked register`）。缓存名的版本号（`-7.0.0`）变了不影响，我们删全部缓存。

## 服务器端（让所有用户的浏览器自己清掉）
在 Joget 前面的反向代理上，把两个 Service Worker 地址换成一个会自我注销的脚本。浏览器在用户下次打开页面时检查到脚本变了，就装上它，它清掉缓存、注销自己。先在每个 UI 关掉 PWA（上面说的 `disablePwa`），否则页面还会继续注册。

nginx 例子（`/jw` 是 context path）：

```nginx
location = /jw/basesw.js        { default_type application/javascript; add_header Cache-Control "no-store"; return 200 $jskin_sw_kill; }
location ~ ^/jw/web/(embed/)?userview/[^/]+/[^/]+/[^/]+/serviceworker$ {
    default_type application/javascript; add_header Cache-Control "no-store"; return 200 $jskin_sw_kill;
}
# http {} 里：
map "" $jskin_sw_kill {
    default "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister();})()));";
}
```

确认：用户的浏览器 DevTools → Application → Service workers 里不再有本站的条目，Cache Storage 为空。所有人都清掉以后（比如一两周后），这两段可以保留，也可以删掉。

## 排查
- 开了开关还看到 Service Worker：Console 过滤 `sw-block`。有 `blocked register` → 挡住了，旧的那条刷新后会消失；什么都没有 → 页面脚本没加载，看 `window.__jskinSwBlockPage` 和 `web_accessible_resources`。
- 网址是 `http://`（不是 https，也不是 localhost）：浏览器本来就不允许 Service Worker，这个开关没有作用，卡顿原因在别处。
