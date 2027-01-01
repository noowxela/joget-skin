#!/usr/bin/env node
/**
 * Unit tests for scripts/release-notes.mjs (no network).
 */
import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";
import { extractVersionBody, buildReleaseNotes, installNote, normalizeVersion } from "../scripts/release-notes.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SCRIPT = path.join(ROOT, "scripts/release-notes.mjs");

let failed = 0;
let ran = 0;
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function test(name, fn) {
  ran++;
  try { fn(); console.log(`PASS  ${name}`); }
  catch (err) { failed++; console.log(`FAIL  ${name}\n      ${err.message}`); }
}

const SAMPLE = `# 更新日志

引言。

## 1.4.2 — 2026-12-01

发布前说明。

### 新增
- 新功能

### 修复
- 修了一个问题

## 1.4.1 — 2026-11-22

### 新增
- 自托管自动更新
`;

test("normalizeVersion strips a leading v", () => {
  assert(normalizeVersion("v1.4.7") === "1.4.7", "v prefix");
  assert(normalizeVersion(" 1.4.7 ") === "1.4.7", "spaces");
});

test("extractVersionBody returns the body without the version heading", () => {
  const body = extractVersionBody(SAMPLE, "1.4.2");
  assert(body.startsWith("发布前说明。"), body);
  assert(body.includes("### 新增") && body.includes("- 修了一个问题"), body);
  assert(!body.includes("## 1.4.2"), "heading leaked");
  assert(!body.includes("1.4.1"), "next version leaked");
  const last = extractVersionBody(SAMPLE, "v1.4.1");
  assert(last === "### 新增\n- 自托管自动更新", JSON.stringify(last));
  assert(extractVersionBody(SAMPLE, "9.9.9") === null, "missing version");
});

test("buildReleaseNotes appends the install note after a --- separator", () => {
  const notes = buildReleaseNotes(SAMPLE, "1.4.2");
  assert(notes.includes("- 新功能\n"), notes);
  assert(notes.includes("\n\n---\n\nSigned self-hosted build of Skin for Joget DX v1.4.2."), notes);
  assert(notes.includes("(\`about:addons\` → Install Add-on From File)"), notes);
  assert(notes.includes("[docs/15-auto-update.md](https://github.com/noowxela/joget-skin/blob/main/docs/15-auto-update.md)"), notes);
  assert(notes.endsWith("\n"), "trailing newline");
});

test("missing version falls back to the install note alone", () => {
  assert(buildReleaseNotes(SAMPLE, "9.9.9") === installNote("9.9.9") + "\n", "fallback");
  assert(buildReleaseNotes(null, "1.4.2") === installNote("1.4.2") + "\n", "missing file");
  assert(!buildReleaseNotes(SAMPLE, "9.9.9").includes("---"), "no separator in fallback");
});

test("CLI writes a notes file; repo CHANGELOG.md has a body for every released version", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jskin-notes-"));
  const out = path.join(dir, "notes.md");
  const ok = spawnSync(process.execPath, [SCRIPT, "v1.4.7", "--changelog", path.join(ROOT, "CHANGELOG.md"), "--output", out], { encoding: "utf8" });
  assert(ok.status === 0, ok.stderr);
  const notes = fs.readFileSync(out, "utf8");
  assert(notes.includes("Service Worker"), notes.slice(0, 200));
  assert(notes.includes("Signed self-hosted build of Skin for Joget DX v1.4.7."), "install note");
  assert(!/^## /m.test(notes), "heading leaked");
  const missing = spawnSync(process.execPath, [SCRIPT, "0.0.1", "--changelog", path.join(ROOT, "CHANGELOG.md")], { encoding: "utf8" });
  assert(missing.status === 0 && missing.stdout === installNote("0.0.1") + "\n", missing.stdout + missing.stderr);
  const bad = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8" });
  assert(bad.status !== 0, "no version should fail");
  fs.rmSync(dir, { recursive: true, force: true });
});

console.log(`\n${ran - failed}/${ran} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
