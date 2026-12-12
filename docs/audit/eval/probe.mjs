#!/usr/bin/env node
/**
 * T1 hidden probes: drive the extension in Chrome against a local fixture page (no Joget).
 *
 *   PLAYWRIGHT=/path/to/playwright/index.mjs node probe.mjs <repo dir>   → JSON on stdout
 *
 * The fixture (fixture/builder.html) is served at fake Joget builder URLs via page.route, and the
 * repo's content scripts are injected in manifest.json order with a browser.storage stub,
 * the same way tests/run.mjs does it. Uses the installed Google Chrome (channel "chrome").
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
const FIXTURE = fs.readFileSync(path.join(HERE, "fixture", "builder.html"), "utf8");
const ORIGIN = "http://joget.test";
const PROCESS = `${ORIGIN}/jw/web/console/app/crm/1/process/builder`;
const FORM = `${ORIGIN}/jw/web/console/app/crm/1/form/builder/crm_account`;
const NOTICE = '<div class="alert alert-info builder-notice" id="n1">Notice one</div>';
const PLUGIN = '<div class="alert alert-warning error missingplugin" id="pa1">Missing plugin</div>';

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
    runtime: { getManifest: () => (${JSON.stringify({ version: manifest.version })}), getURL: (p) => location.origin + "/__jskin_ext/" + p } };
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
let banners = { [PROCESS]: NOTICE + PLUGIN, [FORM]: PLUGIN };
await ctx.route(`${ORIGIN}/**`, (route) => {
  const u = route.request().url().split("#")[0];
  if (u.includes("/__jskin_ext/")) return route.fulfill({ status: 404, body: "" });
  return route.fulfill({ status: 200, contentType: "text/html", body: FIXTURE.replace("<!--BANNERS-->", banners[u] ?? "") });
});

const errors = [];
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
const wait = (ms) => page.waitForTimeout(ms);

async function inject() {
  const { css, js } = scriptsFor(page.url());
  await page.addScriptTag({ content: STUB });
  for (const f of css) await page.addStyleTag({ content: read(f) }).catch((e) => errors.push("css " + f + ": " + e.message));
  for (const f of js) await page.addScriptTag({ content: read(f) }).catch((e) => errors.push("js " + f + ": " + e.message));
  await page.waitForFunction(() => document.documentElement.classList.contains("joget-skin"), null, { timeout: 5000 }).catch(() => {});
  await wait(900);
}
async function go(url) { await page.goto(url); await inject(); }
async function reload() { await page.reload(); await inject(); }
const visible = (sel) => page.evaluate((s) => {
  const els = [...document.querySelectorAll(s)];
  if (!els.length) return null;
  return els.every((el) => {
    const cs = getComputedStyle(el);
    return el.getClientRects().length > 0 && cs.visibility !== "hidden" && Number(cs.opacity) > 0 && el.offsetHeight > 0;
  });
}, sel);
const hidden = async (sel) => { const v = await page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => {
  const cs = getComputedStyle(el);
  return el.getClientRects().length === 0 || cs.visibility === "hidden" || Number(cs.opacity) === 0 || el.offsetHeight === 0;
}), sel); return v.length > 0 && v.every(Boolean); };
const inMenu = (id) => page.evaluate((i) => !!document.querySelector("#jskin-tool-menu #" + i), id);
const exists = (id) => page.evaluate((i) => !!document.getElementById(i), id);
const click = async (id) => { await page.evaluate((i) => document.getElementById(i)?.click(), id); await wait(500); };
const ls = () => page.evaluate(() => localStorage.getItem("jogetSkinNotice"));
const N = ".alert.builder-notice";

const probes = {};
const sanity = {};
async function probe(name, fn) {
  try { probes[name] = !!(await fn()); } catch (e) { probes[name] = false; probes[name + ":error"] = String(e.message).slice(0, 160); }
}

await go(PROCESS);
await page.evaluate(() => localStorage.clear());
await reload();
await probe("P1 menu has #jskin-notice-btn when a banner exists", () => inMenu("jskin-notice-btn"));
const p1 = probes["P1 menu has #jskin-notice-btn when a banner exists"];
// probes after P1 are gated on it: without the feature they would pass vacuously
sanity.ccInMenu = await inMenu("jskin-cc-btn"); sanity.paInMenu = await inMenu("jskin-pa-btn"); sanity.paHidden = await hidden(".alert.missingplugin");
await probe("P2 banner hidden by default", () => hidden(N));
await click("jskin-notice-btn");
await probe("P3 click shows the banner", async () => p1 && (await visible(N)));
await probe("P4 localStorage jogetSkinNotice is \"1\" when shown", async () => (await ls()) === "1");
await reload();
await probe("P5 shown state survives reload", async () => p1 && (await visible(N)));
await click("jskin-notice-btn");
await probe("P6 second click hides it and clears the \"1\"", async () => (await hidden(N)) && (await ls()) !== "1");
await reload();
await probe("P7 hidden state survives reload", () => hidden(N));
await page.evaluate(() => { const d = document.createElement("div"); d.className = "alert alert-info builder-notice"; d.id = "n2"; d.textContent = "late"; document.body.prepend(d); });
await wait(600);
await probe("P8 a banner inserted later is hidden too", () => hidden("#n2"));
await probe("P9 regression: Canvas Controls and plugin-warning items still in the menu, plugin warning still hidden",
  async () => p1 && (await inMenu("jskin-cc-btn")) && (await inMenu("jskin-pa-btn")) && (await hidden(".alert.missingplugin")));
await click("jskin-notice-btn");
await probe("P10 showing notices does not show plugin warnings", async () => p1 && (await visible(N)) && (await hidden(".alert.missingplugin")));
await go(FORM);
await probe("P11 no menu item on a page without banners", async () => p1 && (await exists("jskin-tool-menu")) && !(await exists("jskin-notice-btn")));
await go(PROCESS);
await page.evaluate(() => localStorage.removeItem("jogetSkinNotice"));
await reload();
await page.evaluate(() => window.browser.storage.local.set({ jogetSkinEnabled: false }));
await wait(900);
await probe("P12 skin off: banner shown as Joget's, item gone", async () => p1 && !(await page.evaluate(() => document.documentElement.classList.contains("joget-skin"))) && (await visible(N)) && !(await exists("jskin-notice-btn")));
await page.evaluate(() => window.browser.storage.local.set({ jogetSkinEnabled: true }));

await browser.close();
const names = Object.keys(probes).filter((k) => !k.includes(":error"));
const passed = names.filter((k) => probes[k]).length;
console.log(JSON.stringify({ passed, total: names.length, probes, sanity, errors: [...new Set(errors)] }, null, 1));
