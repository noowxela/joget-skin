#!/usr/bin/env node
/**
 * T2 hidden probes (Mac ⌘⇧Z redo): drive the extension in Chrome against fixture/t2-builder.html.
 *
 *   PLAYWRIGHT=/path/to/playwright/index.mjs node probe_t2.mjs <repo dir>   → JSON on stdout
 *
 * Unlike T1, content scripts run in a real isolated world (CDP Page.createIsolatedWorld), so like a
 * shipped content script they see the page DOM but not page globals such as CustomBuilder. Files in
 * manifest web_accessible_resources are served at browser.runtime.getURL(...) for page-side scripts.
 * The fixture models Joget's own shortcut handling (see the comment in fixture/t2-builder.html).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(process.argv[2] || ".");
const pw = process.env.PLAYWRIGHT;
const { chromium } = await import(pw ? pathToFileURL(pw).href : "playwright");

const read = (f) => fs.readFileSync(path.join(REPO, f), "utf8");
const manifest = JSON.parse(read("manifest.json"));
const FIXTURE = fs.readFileSync(path.join(HERE, "fixture", "t2-builder.html"), "utf8");
const BLANK = fs.readFileSync(path.join(HERE, "fixture", "t2-blank.html"), "utf8");
const ORIGIN = "http://joget.test";
const FORM = `${ORIGIN}/jw/web/console/app/crm/1/form/builder/crm_account`;
const WAR = new Set((manifest.web_accessible_resources || []).flatMap((w) => w.resources || []));

const STUB = `(() => {
  if (window.browser && window.browser.__jskinStub) return;
  const K = "__jskinStubStore";
  const load = () => { try { return JSON.parse(sessionStorage.getItem(K) || "{}"); } catch (e) { return {}; } };
  const listeners = [];
  const local = {
    async get(d) {
      const s = load();
      if (d == null) return { ...s };
      if (typeof d === "string") return d in s ? { [d]: s[d] } : {};
      if (Array.isArray(d)) { const o = {}; d.forEach((k) => { if (k in s) o[k] = s[k]; }); return o; }
      const o = {}; for (const k of Object.keys(d)) o[k] = k in s ? s[k] : d[k]; return o;
    },
    async set(obj) {
      const s = load(); const changes = {};
      for (const k of Object.keys(obj)) { changes[k] = { oldValue: s[k], newValue: obj[k] }; s[k] = obj[k]; }
      sessionStorage.setItem(K, JSON.stringify(s));
      listeners.forEach((fn) => { try { fn(changes, "local"); } catch (e) {} });
    },
  };
  window.browser = { __jskinStub: true, storage: { local, onChanged: { addListener: (fn) => listeners.push(fn) } },
    runtime: { getManifest: () => (${JSON.stringify({ version: manifest.version })}), getURL: (p) => location.origin + "/__jskin_ext/" + String(p).replace(/^\\//, "") } };
  window.chrome = window.chrome || window.browser;
})();`;

function scriptsFor(url) {
  const u = new URL(url);
  const toRe = (m) => new RegExp("^" + m.replace(/^\*:\/\/\*/, "").replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
  const css = [], js = [];
  for (const cs of manifest.content_scripts || []) {
    if (!(cs.matches || []).some((m) => toRe(m).test(u.pathname))) continue;
    (cs.css || []).forEach((f) => css.push(f));
    (cs.js || []).forEach((f) => js.push(f));
  }
  return { css, js };
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.route(`${ORIGIN}/**`, (route) => {
  const u = new URL(route.request().url());
  if (u.pathname.startsWith("/__jskin_ext/")) {
    const f = decodeURIComponent(u.pathname.slice("/__jskin_ext/".length));
    if (!WAR.has(f) || !fs.existsSync(path.join(REPO, f))) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ status: 200, contentType: f.endsWith(".css") ? "text/css" : "text/javascript", body: read(f) });
  }
  if (u.pathname === "/jw/builder/blank.jsp") return route.fulfill({ status: 200, contentType: "text/html", body: BLANK });
  return route.fulfill({ status: 200, contentType: "text/html", body: FIXTURE });
});

const errors = [];
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
const cdp = await ctx.newCDPSession(page);
await cdp.send("Runtime.enable");
cdp.on("Runtime.exceptionThrown", (e) => errors.push(String(e.exceptionDetails?.exception?.description || e.exceptionDetails?.text).split("\n")[0].slice(0, 200)));
const wait = (ms) => page.waitForTimeout(ms);
let world = null;

async function iso(expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, contextId: world, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]);
  return r.result.value;
}
async function inject() {
  await page.waitForFunction(() => window.__frameReady === true, null, { timeout: 5000 }).catch(() => errors.push("fixture iframe not ready"));
  const { frameTree } = await cdp.send("Page.getFrameTree");
  ({ executionContextId: world } = await cdp.send("Page.createIsolatedWorld", { frameId: frameTree.frame.id, worldName: "jskin-eval", grantUniveralAccess: true }));
  const { css, js } = scriptsFor(page.url());
  await iso(STUB);
  for (const f of css) await page.addStyleTag({ content: read(f) }).catch((e) => errors.push("css " + f + ": " + e.message));
  for (const f of js) await iso(read(f) + "\n//# sourceURL=" + f).catch((e) => errors.push("js " + f + ": " + e.message));
  await page.waitForFunction(() => document.documentElement.classList.contains("joget-skin"), null, { timeout: 5000 }).catch(() => {});
  await wait(900);
}
async function go(url) { await page.goto(url); await inject(); }

const frame = () => page.frames().find((f) => f.url().endsWith("/jw/builder/blank.jsp"));
async function focus(where) {
  if (where === "main") await page.evaluate(() => { document.activeElement?.blur(); window.focus(); });
  if (where === "input") await page.focus("#prop-input");
  if (where === "frame") await frame().locator("body").click({ position: { x: 600, y: 150 } });
  if (where === "frameinput") await frame().focus("#canvas-input");
}
async function press(keys, where = "main", seed = 3) {
  await page.evaluate((n) => window.__seed(n), seed);
  await focus(where);
  await page.keyboard.press(keys);
  await wait(250);
  return page.evaluate(() => ({ ...window.__ev, undoLeft: CustomBuilder.undoStack.length }));
}
const setSkin = async (on) => { await iso(`browser.storage.local.set({ jogetSkinEnabled: ${on} })`); await wait(900); };

const probes = {};
const sanity = {};
async function probe(name, fn) {
  try { probes[name] = !!(await fn()); } catch (e) { probes[name] = false; probes[name + ":error"] = String(e.message).slice(0, 160); }
}
const CMD = "Meta+Shift+KeyZ";

await go(FORM);
sanity.ctrlShiftZ = await press("Control+Shift+KeyZ");
sanity.metaZ = await press("Meta+KeyZ");
sanity.menu = await page.evaluate(() => !!document.querySelector("#jskin-tool-menu #jskin-hotkeys-group"));
await probe("Q1 ⌘⇧Z redoes once (page focused)", async () => { const r = await press(CMD); return r.redo === 1 && r.undo === 0; });
const q1 = probes["Q1 ⌘⇧Z redoes once (page focused)"];
// probes marked [gated] would pass vacuously without the feature
await probe("Q2 [gated] Ctrl+Shift+Z still redoes exactly once", async () => { const r = await press("Control+Shift+KeyZ"); return q1 && r.redo === 1 && r.undo === 0; });
await probe("Q3 [gated] ⌘Z still undoes once and does not redo", async () => { const r = await press("Meta+KeyZ"); return q1 && r.undo === 1 && r.redo === 0; });
await probe("Q4 ⌘⇧Z redoes once with focus in a page text input", async () => { const r = await press(CMD, "input"); return r.redo === 1 && r.undo === 0; });
await probe("Q5 ⌘⇧Z redoes once with focus in the canvas iframe", async () => { const r = await press(CMD, "frame"); return r.redo === 1 && r.undo === 0; });
await probe("Q6 ⌘⇧Z redoes once with focus in a text input inside the canvas iframe", async () => { const r = await press(CMD, "frameinput"); return r.redo === 1 && r.undo === 0; });
const before = errors.length;
await probe("Q7 [gated] nothing to redo: ⌘⇧Z is a harmless no-op", async () => { const r = await press(CMD, "main", 0); return q1 && r.redo === 0 && r.undo === 0 && r.undoLeft === 0 && errors.length === before; });
await setSkin(false);
await probe("Q8 [gated] skin off: ⌘⇧Z does nothing (Joget behaviour)", async () => { const r = await press(CMD); return q1 && r.redo === 0 && r.undo === 0; });
await setSkin(true);
await probe("Q9 skin back on (no reload): ⌘⇧Z redoes once again", async () => { const r = await press(CMD); return r.redo === 1 && r.undo === 0; });
await probe("Q10 [gated] regression: Ctrl+Z undo, redo button click and the tool menu still work", async () => {
  const u = await press("Control+KeyZ");
  await page.evaluate(() => window.__seed(2));
  await page.evaluate(() => document.getElementById("redo-btn").click());
  const c = await page.evaluate(() => window.__ev.redo);
  const menu = await page.evaluate(() => !!document.querySelector("#jskin-tool-menu #jskin-hotkeys-group"));
  return q1 && u.undo === 1 && u.redo === 0 && c === 1 && menu;
});
await probe("Q11 shortcut panel no longer says ⌘⇧Z does not work", () => {
  const shipped = new Set((manifest.content_scripts || []).flatMap((c) => c.js || []));
  return ![...shipped].some((f) => fs.existsSync(path.join(REPO, f)) && /⌘⇧Z\s*不(会)?触发/.test(read(f)));
});

await browser.close();
const names = Object.keys(probes).filter((k) => !k.includes(":error"));
const passed = names.filter((k) => probes[k]).length;
console.log(JSON.stringify({ passed, total: names.length, probes, sanity, errors: [...new Set(errors)] }, null, 1));
