#!/usr/bin/env node
// Unit test for scripts/build-chrome.mjs (no Joget, no browser needed).
import assert from "assert/strict";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { toChromeManifest, originOnly, runtimeFiles, PAGE_HOOK } from "../scripts/build-chrome.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("PASS " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name + "\n  " + e.message);
  }
}

const m = toChromeManifest(src);

test("source manifest is untouched", () => {
  assert.ok(src.browser_specific_settings.gecko.id);
  assert.ok(src.content_scripts.some((cs) => cs.css_origin));
});
test("drops Firefox-only keys", () => {
  assert.equal(m.browser_specific_settings, undefined);
  assert.ok(m.content_scripts.every((cs) => !("css_origin" in cs)));
});
test("keeps version and MV3", () => {
  assert.equal(m.manifest_version, 3);
  assert.equal(m.version, src.version);
  assert.equal(m.minimum_chrome_version, "111");
});
test("every js list starts with compat.js (browser shim)", () => {
  for (const cs of m.content_scripts) {
    if (cs.js && cs.world !== "MAIN") {
      assert.equal(cs.js[0], "compat.js", JSON.stringify(cs.matches));
    }
  }
});
test("adds the MAIN-world save hook once, on the chime pages", () => {
  const hooks = m.content_scripts.filter((cs) => (cs.js || []).includes(PAGE_HOOK));
  assert.equal(hooks.length, 1);
  assert.equal(hooks[0].world, "MAIN");
  const chime = m.content_scripts.find((cs) => (cs.js || []).includes("savechime.js"));
  assert.deepEqual(hooks[0].matches, chime.matches);
  assert.equal(toChromeManifest(m).content_scripts.filter((cs) => (cs.js || []).includes(PAGE_HOOK)).length, 1);
});
test("web_accessible_resources matches are origin-only", () => {
  assert.equal(originOnly("*://*/jw/*"), "*://*/*");
  assert.equal(originOnly("https://example.com/a/b"), "https://example.com/*");
  for (const w of m.web_accessible_resources) {
    for (const p of w.matches) {
      assert.match(p, /^[^:]+:\/\/[^/]+\/\*$/);
    }
  }
});
test("ships the full-page settings and all its scripts and styles", () => {
  assert.deepEqual(m.options_ui, { page: "settings.html", open_in_tab: true });
  assert.equal(m.options_page, undefined);
  const files = runtimeFiles(m);
  assert.ok(files.includes(m.options_ui.page));
  const html = fs.readFileSync(path.join(root, m.options_ui.page), "utf8");
  for (const match of html.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="([^"]+)"/g)) {
    assert.ok(files.includes(match[1]), "settings asset missing from Chrome build: " + match[1]);
  }
  assert.deepEqual(m.permissions, src.permissions);
});
test("accepts a legacy options_page manifest", () => {
  const legacy = JSON.parse(JSON.stringify(src));
  delete legacy.options_ui;
  legacy.options_page = "settings.html";
  const converted = toChromeManifest(legacy);
  assert.deepEqual(converted.options_ui, { page: "settings.html", open_in_tab: true });
  assert.equal(converted.options_page, undefined);
});

test("all runtime files exist", () => {
  for (const f of runtimeFiles(m)) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  assert.ok(runtimeFiles(m).includes("popup.html"));
  assert.ok(!runtimeFiles(m).some((f) => /^(docs|tests|scripts|screenshots)\//.test(f)));
});

test("fits Chrome Web Store limits (description <= 132, name <= 75, no update_url)", () => {
  assert.ok(m.description.length <= 132, "description is " + m.description.length + " chars");
  assert.ok(m.name.length <= 75, "name is " + m.name.length + " chars");
  assert.equal(m.update_url, undefined);
});

if (failed) {
  console.log(failed + " failed");
  process.exit(1);
}
