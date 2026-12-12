/**
 * Joget Skin — participant lane reorder, PAGE side (unreleased).
 * Injected by lanereorder.js as <script src> (web_accessible_resources), so it runs in the page and
 * can call Joget's own ProcessBuilder / CustomBuilder. No messages, no wrappedJSObject.
 *
 * Joget's Process Builder (DX 9.1.2) lays the participant lanes out by itself and gives them
 * draggable:false, so a lane cannot be moved. The order is whatever order
 * ProcessBuilder.currentProcessData.participants has; on save it becomes the XPDL
 * JaWE_GRAPH_WORKFLOW_PARTICIPANT_ORDER attribute (pbuilder.js updateXpdl, "update participant order").
 *
 * This script adds a small grip at the top-left corner of every lane (an HTML overlay over the canvas,
 * not inside Joget's SVG, so Joget's re-renders do not wipe it). Dragging the grip up or down and
 * dropping it moves the lane; the move goes through Joget's own path:
 *   1. reorder currentProcessData.participants (the saved order),
 *   2. stack the lanes in the new order and shift each lane's activities with it,
 *   3. ProcessBuilder.renderLFWithData(graphData, true): renders, re-fits lanes / pool / edges,
 *      persists the activity offsets and calls CustomBuilder.update(addToUndo=true).
 * Nothing is saved to the server; the user presses Save as usual. Undo / redo work.
 */
(function () {
  "use strict";
  if (window.__jskinLaneReorderPage) {
    return;
  }
  window.__jskinLaneReorderPage = true;

  const ROOT = document.documentElement;
  const LAYER_ID = "jskin-lane-layer";
  const LANE_SEL = "g[id^='laneID_']";
  let scheduled = false;
  let drag = null;

  const active = () => ROOT.classList.contains("joget-skin") && document.body && document.body.classList.contains("process") &&
    window.ProcessBuilder && window.ProcessBuilder.lf && typeof window.ProcessBuilder.renderLFWithData === "function" &&
    window.ProcessBuilder.currentProcessData && Array.isArray(window.ProcessBuilder.currentProcessData.participants) &&
    !window.ProcessBuilder.readonly;

  function laneShapes() {
    const out = [];
    document.querySelectorAll("#builder_canvas " + LANE_SEL).forEach((g) => {
      const rect = g.querySelector("rect.lf-basic-shape");
      if (rect) {
        const r = rect.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          out.push({ id: g.id, label: g.getAttribute("data-cbuilder-label") || g.id, r });
        }
      }
    });
    return out.sort((a, b) => a.r.top - b.r.top);
  }

  function layer() {
    const canvas = document.getElementById("builder_canvas");
    let l = document.getElementById(LAYER_ID);
    if (!canvas) {
      if (l) {
        l.remove();
      }
      return null;
    }
    if (!l) {
      l = document.createElement("div");
      l.id = LAYER_ID;
      document.body.append(l);
    }
    const c = canvas.getBoundingClientRect();
    Object.assign(l.style, { left: c.left + "px", top: c.top + "px", width: c.width + "px", height: c.height + "px" });
    return l;
  }

  function sync() {
    scheduled = false;
    if (drag) {
      return;
    }
    const existing = document.getElementById(LAYER_ID);
    if (!active()) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    const lanes = laneShapes();
    const l = layer();
    if (!l) {
      return;
    }
    l.querySelectorAll(".jskin-lane-grip").forEach((g) => {
      if (!lanes.some((x) => x.id === g.dataset.lane)) {
        g.remove();
      }
    });
    if (lanes.length < 2) {
      l.textContent = "";
      return;
    }
    const c = l.getBoundingClientRect();
    for (const lane of lanes) {
      let grip = l.querySelector('.jskin-lane-grip[data-lane="' + lane.id + '"]');
      if (!grip) {
        grip = document.createElement("div");
        grip.className = "jskin-lane-grip";
        grip.dataset.lane = lane.id;
        grip.innerHTML = '<i class="las la-arrows-alt-v"></i>';
        grip.addEventListener("pointerdown", onDown);
        l.append(grip);
      }
      grip.title = "拖动调整参与者顺序：" + lane.label;
      // stays inside the lane and inside the visible canvas
      const left = Math.min(Math.max(lane.r.left + 8, c.left + 8), lane.r.right - 32) - c.left;
      const top = Math.min(Math.max(lane.r.top + 8, c.top + 8), lane.r.bottom - 32) - c.top;
      grip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
      grip.hidden = lane.r.bottom < c.top + 16 || lane.r.top > c.bottom - 16 || lane.r.right < c.left + 16 || lane.r.left > c.right - 16;
    }
  }

  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(sync);
    }
  }

  /* ---------- drag ---------- */
  function targetIndex(y) {
    // index the dragged lane will have once dropped: how many of the other lanes are above the pointer
    return drag.others.filter((o) => o.r.top + o.r.height / 2 < y).length;
  }

  function onDown(e) {
    if (e.button !== 0 || !active()) {
      return;
    }
    const lanes = laneShapes();
    const me = lanes.find((x) => x.id === e.currentTarget.dataset.lane);
    if (!me) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const l = document.getElementById(LAYER_ID);
    const ghost = document.createElement("div");
    ghost.className = "jskin-lane-ghost";
    const line = document.createElement("div");
    line.className = "jskin-lane-line";
    l.append(ghost, line);
    const c = l.getBoundingClientRect();
    drag = {
      id: me.id, from: lanes.indexOf(me), to: lanes.indexOf(me), startY: e.clientY, me, c, ghost, line, grip: e.currentTarget,
      others: lanes.filter((x) => x !== me),
    };
    drag.grip.classList.add("jskin-dragging");
    drag.grip.setPointerCapture(e.pointerId);
    drag.grip.addEventListener("pointermove", onMove);
    drag.grip.addEventListener("pointerup", onUp);
    drag.grip.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", onKey, true);
    Object.assign(ghost.style, { left: me.r.left - c.left + "px", top: me.r.top - c.top + "px", width: me.r.width + "px", height: me.r.height + "px" });
    onMove(e);
  }

  function onMove(e) {
    if (!drag) {
      return;
    }
    const dy = e.clientY - drag.startY;
    drag.ghost.style.transform = "translateY(" + Math.round(dy) + "px)";
    drag.to = targetIndex(drag.me.r.top + drag.me.r.height / 2 + dy);
    const o = drag.others;
    const y = drag.to === 0 ? o[0].r.top : o[drag.to - 1].r.bottom;
    drag.line.style.cssText = "left:" + Math.round(Math.min(o[0].r.left, drag.me.r.left) - drag.c.left) + "px;top:" + Math.round(y - drag.c.top - 1) + "px;width:" + Math.round(drag.me.r.width) + "px";
    drag.line.hidden = drag.to === drag.from;
  }

  function endDrag() {
    if (!drag) {
      return null;
    }
    const d = drag;
    drag = null;
    window.removeEventListener("keydown", onKey, true);
    d.grip.removeEventListener("pointermove", onMove);
    d.grip.removeEventListener("pointerup", onUp);
    d.grip.removeEventListener("pointercancel", cancel);
    d.grip.classList.remove("jskin-dragging");
    d.ghost.remove();
    d.line.remove();
    return d;
  }
  function cancel() {
    endDrag();
    schedule();
  }
  function onUp(e) {
    onMove(e);
    const d = endDrag();
    if (d && d.to !== d.from) {
      try {
        reorder(d.id, d.to);
      } catch (err) {
        console.error("[joget-skin] lane reorder failed", err);
      }
    }
    schedule();
  }
  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  }

  /* ---------- the actual move, through Joget's own render / persist path ---------- */
  function reorder(laneId, to) {
    const PB = window.ProcessBuilder;
    const g = PB.lf.getGraphData();
    const lanes = g.nodes.filter((n) => n.type === "lane").sort((a, b) => a.y - b.y);
    const from = lanes.findIndex((l) => l.id === laneId);
    if (from < 0 || to < 0 || to >= lanes.length || from === to) {
      return;
    }
    const order = lanes.slice();
    order.splice(to, 0, order.splice(from, 1)[0]);

    // 1. the saved order (becomes JaWE_GRAPH_WORKFLOW_PARTICIPANT_ORDER)
    const rank = new Map(order.map((l, i) => [PB.removeLanePrefix(l.id), i]));
    const pd = PB.currentProcessData;
    pd.participants.sort((a, b) => rank.get(a.properties.id) - rank.get(b.properties.id));

    // 2. stack the lanes in the new order from the old top edge; activities travel with their lane
    const nodes = new Map(g.nodes.map((n) => [n.id, n]));
    let top = lanes[0].y - lanes[0].properties.height / 2;
    for (const lane of order) {
      const dy = top + lane.properties.height / 2 - lane.y;
      lane.y += dy;
      for (const id of Array.from(lane.children || [])) {
        const n = nodes.get(id);
        if (n) {
          n.y += dy;
          if (n.text && typeof n.text.y === "number") {
            n.text.y += dy;
          }
        }
      }
      top += lane.properties.height;
    }
    const pool = g.nodes.find((n) => n.type === "pool");
    if (pool && Array.isArray(pool.children)) {
      pool.children = order.map((l) => l.id);
    }

    // 3. Joget re-fits lanes, pool and edges, writes the activity offsets and calls CustomBuilder.update(true)
    PB.renderLFWithData(g, true);
  }

  /* ---------- keep the grips in step with Joget's re-renders, panning and zooming ---------- */
  new MutationObserver((muts) => {
    if (muts.some((m) => !(m.target.closest && m.target.closest("#" + LAYER_ID)))) {
      schedule();
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["transform", "class", "style", "x", "y", "width", "height"] });
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, true);
  schedule();
})();
