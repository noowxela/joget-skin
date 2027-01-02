#!/usr/bin/env node
/**
 * Build GitHub Release notes for one version from CHANGELOG.md.
 * No dependencies.
 *
 *   node scripts/release-notes.mjs 1.4.7                 # print to stdout
 *   node scripts/release-notes.mjs v1.4.7 --output notes.md
 *   node scripts/release-notes.mjs 1.4.7 --changelog path/to/CHANGELOG.md
 *
 * The notes are the version's CHANGELOG.md body (### 新增 / 改进 / 修复 ...),
 * without its "## <version> — <date>" heading, followed by the install note.
 * If the version is not in CHANGELOG.md, the notes are the install note alone.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const DEFAULT_REPO = "https://github.com/noowxela/joget-skin";
const HEADING_RE = /^##\s+v?(\d+(?:\.\d+)*)\s+[—–-]\s+(\d{4}-\d{2}-\d{2})\s*$/;
const ANY_H2_RE = /^##\s+/;

export function normalizeVersion(v) {
  return String(v || "").trim().replace(/^v/i, "");
}

export function installNote(version, { repo = DEFAULT_REPO } = {}) {
  const v = normalizeVersion(version);
  return `Signed self-hosted build of Skin for Joget DX v${v}. Install the .xpi once (\`about:addons\` → Install Add-on From File); later versions update automatically. See [docs/15-auto-update.md](${repo}/blob/main/docs/15-auto-update.md).\n\nChrome / Edge: download \`joget-skin-chrome.zip\`, unzip it to a folder you keep, then \`chrome://extensions\` → Developer mode → Load unpacked. On a Mac, later updates: double-click \`Update Skin for Joget DX.command\` in that folder, then reload (↻) the extension. See [docs/19-chrome.md](${repo}/blob/main/docs/19-chrome.md).`;
}

/** Raw markdown body of one version in CHANGELOG.md, or null if absent. */
export function extractVersionBody(md, version) {
  const want = normalizeVersion(version);
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(HEADING_RE);
    if (m && m[1] === want) { start = i + 1; break; }
  }
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start; i < lines.length; i++) {
    if (ANY_H2_RE.test(lines[i])) { end = i; break; }
  }
  return lines.slice(start, end).join("\n").trim();
}

export function buildReleaseNotes(md, version, opts = {}) {
  const body = md == null ? null : extractVersionBody(md, version);
  const note = installNote(version, opts);
  if (!body) return `${note}\n`;
  return `${body}\n\n---\n\n${note}\n`;
}

function usage(code = 1) {
  console.error(`Usage: node scripts/release-notes.mjs <version> [--changelog CHANGELOG.md] [--output <file>] [--repo <url>]`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") usage(0);
    if (a === "--changelog" || a === "--output" || a === "--repo") {
      const v = argv[++i];
      if (v == null || v.startsWith("--")) throw new Error(`${a} needs a value`);
      opts[a.slice(2)] = v;
      continue;
    }
    if (a.startsWith("--")) throw new Error(`unknown argument: ${a}`);
    if (opts.version) throw new Error(`unexpected argument: ${a}`);
    opts.version = a;
  }
  return opts;
}

function isMain() {
  const entry = process.argv[1] && path.resolve(process.argv[1]);
  return entry && entry === fileURLToPath(import.meta.url);
}

if (isMain()) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const version = normalizeVersion(opts.version);
    if (!/^\d+(?:\.\d+)*$/.test(version)) usage(1);
    const changelog = path.resolve(opts.changelog || "CHANGELOG.md");
    const md = fs.existsSync(changelog) ? fs.readFileSync(changelog, "utf8") : null;
    if (md == null) console.error(`warning: ${changelog} not found; using the install note alone`);
    else if (extractVersionBody(md, version) == null) console.error(`warning: CHANGELOG.md has no "## ${version}" entry; using the install note alone`);
    const notes = buildReleaseNotes(md, version, { repo: opts.repo });
    if (opts.output) fs.writeFileSync(path.resolve(opts.output), notes);
    else process.stdout.write(notes);
  } catch (err) {
    console.error(err.message || err);
    process.exit(1);
  }
}
