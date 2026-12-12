# 21. 拖动调整 Process Builder 的参与者泳道顺序 — `lanereorder.js` + `lanereorder-page.js`（Unreleased）

Process Builder 里每个 Participant 是一条横向泳道。Joget 自己不让你拖泳道：顺序只能靠「Add Participant Above / Below」决定。这个模块在每条泳道左上角加一个小把手（↕），上下拖动、松手就换位置和顺序。

## Joget 相关行为和取舍
- **这是 Joget 原生行为，不是皮肤造成的。** 不装皮肤时泳道的 LogicFlow 节点模型是 `draggable: false`，在泳道空白处按住拖也不会动（9.1.2 本机验证过：拖前后每条泳道的 `y` 和 `currentProcessData.participants` 顺序都不变）。
- 泳道在画布上的上下顺序 = `ProcessBuilder.currentProcessData.participants` 数组的顺序；保存时由 `updateXpdl` 写成 XPDL 的 `JaWE_GRAPH_WORKFLOW_PARTICIPANT_ORDER`（`pbuilder/js/pbuilder.js:3650` 的 `order`，`:3681` 起的 “update participant order”）。所以我们只改这个数组，不直接动 XPDL。
- 泳道位置由 Joget 自己的自动布局算：`adjustLane`（`pbuilder/js/pbuilder.js:2395`）按 `y` 从上到下排。我们把泳道按新顺序重新叠起来、让每条泳道里的活动跟着平移，然后调用 `ProcessBuilder.renderLFWithData(graphData, true)`（`:2379`）。它负责重画、重新贴合泳道和 pool、重算连线（`updateEdges`，`:6073`）、把活动的 `x_offset / y_offset` 写回（`updateNodePosition`，`:5968`），并调用 `CustomBuilder.update(true)`，所以撤销 / 重做可用、顶部出现「有未保存修改」。
- 参与者的映射（Mapping）按 `流程::参与者 id` 存，和顺序无关，不用改。
- 不会自动保存，用户照常按 Save。
- 把手是盖在 `#builder_canvas` 上的一层 HTML（`#jskin-lane-layer`），不是塞进 Joget 的 SVG：Joget 一重画 SVG，塞进去的东西就没了。用 `MutationObserver` 跟着画布平移 / 缩放 / 重画更新位置。
- 只有一条泳道、只读模式、或不在 Design 视图（`body[class*="-builder-view"]`）时不显示。拖动中按 Esc 取消。
- 脚本分两半，和 [14](14-process-copy.md) 一样：`lanereorder.js` 只负责用 `<script src>` 注入 `lanereorder-page.js`（`web_accessible_resources`），页面脚本直接调用 `ProcessBuilder`，不用 `wrappedJSObject`，所以 Firefox 和 Chrome 通用。

## 依赖 Joget 9.1.2
| 依赖 | 出处 |
|---|---|
| `ProcessBuilder.currentProcessData.participants`（顺序 = 保存顺序，元素有 `properties.id`） | `pbuilder/js/pbuilder.js:3650-3690` |
| `ProcessBuilder.lf.getGraphData()`：`type: "lane" / "pool"` 节点、`children`、`properties.height`、`text.y` | `pbuilder/js/pbuilder.js:2395-2500` |
| `ProcessBuilder.renderLFWithData(graphData, addToUndo)` | `pbuilder/js/pbuilder.js:2379` |
| `ProcessBuilder.removeLanePrefix`、`ProcessBuilder.readonly` | `pbuilder/js/pbuilder.js` |
| 泳道 DOM：`g#laneID_<参与者 id>` 里的 `rect.lf-basic-shape`，属性 `data-cbuilder-label` | LogicFlow 渲染（`pbuilder/js/logicFlow-extension.min.js`） |
| `body.process`、`#builder_canvas` | `WEB-INF/jsp/cbuilder/base.jsp` |

**脆弱点**：Joget 改了 `renderLFWithData` 的签名、把参与者顺序换成别的数据结构、或者让泳道自己可拖，都要回来看。`getGraphData()` 返回的 `children` 必须是活动节点 id 的数组。

## 排查
- 没有把手：`<html>` 有没有 `joget-skin`；`body` 有没有 `process`；页面里有没有 `#jskin-lane-layer`（没有 → Console 看 `window.__jskinLaneReorderPage` 是不是 `true`，不是就是页面脚本没加载，查 `web_accessible_resources`）。至少要两条泳道。
- 松手后顺序没变：Console 里有没有 `[joget-skin] lane reorder failed`。手动对照 `ProcessBuilder.currentProcessData.participants.map(p => p.properties.id)`。
- 保存后顺序又变回去：看保存出去的 JSON（`CustomBuilder.getJson()`）里 `JaWE_GRAPH_WORKFLOW_PARTICIPANT_ORDER` 的值。
