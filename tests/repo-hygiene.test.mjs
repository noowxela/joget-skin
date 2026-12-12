#!/usr/bin/env node
/**
 * Repo hygiene: facts that the docs state and that a machine can check.
 * No Joget, no Playwright.
 *
 *   node tests/repo-hygiene.test.mjs
 *
 * Why this exists: docs/ and tests/README.md used to carry claims that silently went stale
 * (version in the title, line numbers of our own files, a test list that missed files).
 * Each test below replaces one such prose claim; if one fails, fix the doc (or the code),
 * do not weaken the test.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = (f) => JSON.parse(read(f));
const exists = (f) => fs.existsSync(path.join(ROOT, f));

const manifest = json("manifest.json");
const docFiles = fs.readdirSync(path.join(ROOT, "docs")).filter((f) => f.endsWith(".md")).sort();
const featureDocs = docFiles.filter((f) => /^\d{2}-.+\.md$/.test(f));
const agentTextFiles = ["README.md", "tests/README.md", ...docFiles.map((f) => `docs/${f}`)];

/** Markdown with fenced code blocks blanked out (examples don't count); line numbers are preserved. */
const prose = (f) => read(f).replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, ""));

/* ---------- versions ---------- */

test("manifest.json and package.json have the same version", () => {
  assert.equal(json("package.json").version, manifest.version);
});

test("docs/README.md title carries no version, or the manifest version", () => {
  const title = read("docs/README.md").split("\n")[0];
  const m = title.match(/v(\d+\.\d+\.\d+)/);
  if (m) assert.equal(m[1], manifest.version, `docs/README.md title says v${m[1]}`);
});

test("engines.node and .nvmrc agree on the Node major", () => {
  const major = read(".nvmrc").trim().replace(/^v/, "").split(".")[0];
  const engines = json("package.json").engines?.node ?? "";
  assert.match(engines, new RegExp(`>=\\s*${major}\\b`), `engines.node=${engines}, .nvmrc=${major}`);
});

test("web-ext is pinned to an exact version in devDependencies", () => {
  const v = json("package.json").devDependencies?.["web-ext"];
  assert.match(v ?? "", /^\d+\.\d+\.\d+$/, `web-ext: ${v}`);
});

/* ---------- docs index ---------- */

test("docs/ numbering has no gaps or duplicates", () => {
  const nums = featureDocs.map((f) => Number(f.slice(0, 2)));
  assert.deepEqual(nums, nums.map((_, i) => i + 1));
});

test("docs/README.md links every feature doc", () => {
  const index = read("docs/README.md");
  for (const f of featureDocs) assert.ok(index.includes(`(${f})`), `docs/README.md does not link ${f}`);
});

test("relative markdown links in agent-facing text resolve", () => {
  const bad = [];
  for (const f of agentTextFiles) {
    for (const m of prose(f).matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split("#")[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      if (!fs.existsSync(path.resolve(ROOT, path.dirname(f), target))) bad.push(`${f} -> ${m[1]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("every file shipped by manifest.json is named in a doc under docs/", () => {
  // each shipped file needs a doc that owns its Joget dependencies; the feature doc's title is the usual place
  const files = new Set();
  for (const cs of manifest.content_scripts ?? []) for (const f of [...(cs.js ?? []), ...(cs.css ?? [])]) files.add(f);
  for (const w of manifest.web_accessible_resources ?? []) for (const f of w.resources ?? []) files.add(f);
  files.add(manifest.action?.default_popup);
  const docs = docFiles.map((f) => read(`docs/${f}`)).join("\n");
  const missing = [...files].filter((f) => f && !docs.includes(f));
  assert.deepEqual(missing, []);
});

test("backticked file paths in README.md and docs/README.md exist", () => {
  const bad = [];
  for (const f of ["README.md", "docs/README.md"]) {
    for (const m of prose(f).matchAll(/`([\w./-]+\.(?:js|mjs|css|html|json|sh))`/g)) if (!exists(m[1])) bad.push(`${f}: ${m[1]}`);
  }
  assert.deepEqual(bad, []);
});

/* ---------- tests/README.md ---------- */

test("commands named in README.md and tests/README.md exist", () => {
  const scripts = json("package.json").scripts ?? {};
  const bad = [];
  for (const f of ["README.md", "tests/README.md"]) {
    const text = read(f);
    if (/\bnpm test\b/.test(text) && !scripts.test) bad.push(`${f}: npm test`);
    for (const m of text.matchAll(/\bnpm run ([\w:-]+)/g)) if (!scripts[m[1]]) bad.push(`${f}: npm run ${m[1]}`);
    for (const m of text.matchAll(/\bnode ((?:tests|scripts)\/[\w./-]+\.m?js)\b/g)) if (!exists(m[1])) bad.push(`${f}: node ${m[1]}`);
  }
  assert.deepEqual(bad, []);
});

test("every tests/*.test.mjs file is run by npm test", () => {
  const cmd = json("package.json").scripts?.test ?? "";
  assert.match(cmd, /node --test "?tests\/\*\.test\.mjs"?/, `npm test is: ${cmd}`);
});

test("tests/README.md only cites docs/NN that exist", () => {
  const bad = [];
  for (const m of read("tests/README.md").matchAll(/docs\/(\d{2})\b/g)) {
    if (!featureDocs.some((f) => f.startsWith(m[1] + "-"))) bad.push(m[0]);
  }
  assert.deepEqual(bad, []);
});

/* ---------- no drifting line numbers for files in this repo ---------- */

// Line numbers are allowed only for Joget's own sources (jw.war 9.1.2, an immutable build, written
// with a directory like `builder/builder.js:1013`). Our own files are cited by symbol instead.
const repoBasenames = () => {
  const out = new Set();
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      if (["node_modules", ".git", "screenshots", "web-ext-artifacts", "dist"].includes(e.name)) continue;
      if (e.isDirectory()) walk(path.join(dir, e.name));
      else out.add(e.name);
    }
  };
  walk(".");
  return out;
};

test("docs do not cite line numbers of this repo's own files", () => {
  const own = repoBasenames();
  const bad = [];
  for (const f of agentTextFiles.filter((x) => x.startsWith("docs/") || x.startsWith("tests/"))) {
    prose(f).split("\n").forEach((line, i) => {
      const where = `${f}:${i + 1}`;
      // "123 行", "19-23 行", "第 5 行"
      if (/\d+\s*(?:[-–—~]\s*\d+\s*)?行/.test(line) || /第\s*\d+\s*行/.test(line)) bad.push(`${where} N 行`);
      // `symbol` 34-77  /  symbol() 110-157
      if (/`[^`]+`\s*\d+\s*[-–]\s*\d+/.test(line)) bad.push(`${where} \`symbol\` N-M`);
      // path:123 with no directory and a basename that exists in this repo
      for (const m of line.matchAll(/(?<![\w./-])([\w-]+\.(?:js|css|mjs|json|html|sh))[:：]\s*\d+/g)) {
        if (own.has(m[1])) bad.push(`${where} ${m[0]}`);
      }
    });
  }
  assert.deepEqual(bad, []);
});

/* ---------- invariants documented in prose ---------- */

/** Split a selector list on commas that are not inside (...) or [...]. */
function splitTopLevel(list) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of list) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Selector lists of every style rule (descending into @media/@supports, skipping @keyframes/@font-face). */
function styleSelectors(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  const parse = (from, to, inKeyframes) => {
    let i = from;
    while (i < to) {
      const open = css.indexOf("{", i);
      if (open === -1 || open >= to) break;
      let depth = 1, j = open + 1;
      while (j < to && depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
      const head = css.slice(i, open).trim();
      if (head.startsWith("@")) {
        if (/^@(media|supports|layer|container)\b/.test(head)) parse(open + 1, j - 1, false);
      } else if (!inKeyframes) {
        out.push(head);
      }
      i = j;
    }
  };
  parse(0, css.length, false);
  return out;
}

// Allowed: `html.joget-skin ...`, and `html:not(.joget-skin) ...` (hides our own injected UI when the skin is off).
test("every CSS rule is scoped under html.joget-skin (docs/README.md: turning the class off disables the skin)", () => {
  const files = ["builder.css", "userview.css", "themes/indigo/builder.css", "themes/indigo/userview.css"];
  const bad = [];
  for (const f of files) {
    for (const head of styleSelectors(read(f))) {
      for (const sel of splitTopLevel(head)) {
        if (!/^html(?:\.joget-skin|:not\(\.joget-skin\))(?![\w-])/.test(sel)) bad.push(`${f}: ${sel.slice(0, 80)}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});
