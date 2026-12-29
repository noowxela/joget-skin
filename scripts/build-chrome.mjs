#!/usr/bin/env node
/**
 * Build the Chrome (MV3) version of Joget Skin from the same source as the Firefox add-on.
 * No dependencies. See docs/19-chrome.md.
 *
 *   node scripts/build-chrome.mjs            # → dist/chrome/ and web-ext-artifacts/joget-skin-chrome-<ver>.zip
 *   node scripts/build-chrome.mjs --no-zip   # folder only
 *
 * What changes compared with manifest.json:
 *  - browser_specific_settings (gecko id / update_url) is removed: Chrome warns about it and the
 *    Firefox update feed does not apply to Chrome.
 *  - css_origin is removed from content_scripts (Firefox-only key; Chrome injects as author CSS anyway).
 *  - web_accessible_resources matches become origin-only ("*://*\/*"): Chrome rejects paths other than "/*".
 *  - savechime-page.js is added in the MAIN world on builder pages, because Chrome has no
 *    wrappedJSObject for savechime.js to reach the page's jQuery.
 *  - minimum_chrome_version 111 ("world": "MAIN" in content_scripts).
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

export const MIN_CHROME = "111";
export const PAGE_HOOK = "savechime-page.js";

// Files the extension needs at runtime, besides the ones manifest.json names directly.
const EXTRA_FILES = ["popup.html", "popup.js", "compat.js", "i18n.js", "settings.html", "settings.js", "settings.css", PAGE_HOOK];

export function toChromeManifest(src) {
  const m = JSON.parse(JSON.stringify(src));
  delete m.browser_specific_settings;
  m.minimum_chrome_version = MIN_CHROME;

  // Chrome supports options_ui in both MV2 and MV3; keep the same full-tab settings page.
  if (m.options_ui) {
    delete m.options_page;
  } else if (m.options_page) {
    m.options_ui = { page: m.options_page, open_in_tab: true };
    delete m.options_page;
  }

  m.content_scripts = (m.content_scripts || []).map((cs) => {
    const out = { ...cs };
    delete out.css_origin;
    return out;
  });

  // Page-world half of the save chime, on the same pages as savechime.js.
  const chime = m.content_scripts.find((cs) => (cs.js || []).includes("savechime.js"));
  if (!chime) {
    throw new Error("manifest has no content script entry with savechime.js");
  }
  if (!m.content_scripts.some((cs) => (cs.js || []).includes(PAGE_HOOK))) {
    m.content_scripts.push({
      matches: [...chime.matches],
      js: [PAGE_HOOK],
      run_at: "document_idle",
      all_frames: false,
      world: "MAIN",
    });
  }

  m.web_accessible_resources = (m.web_accessible_resources || []).map((w) => ({
    ...w,
    matches: [...new Set((w.matches || []).map(originOnly))],
  }));
  return m;
}

/** "*://*\/jw/*" → "*://*\/*" (Chrome only accepts "/*" as the path in web_accessible_resources). */
export function originOnly(pattern) {
  const m = /^([^:]+:\/\/[^/]+)\/.*$/.exec(pattern);
  return m ? m[1] + "/*" : pattern;
}

/** Every file the built extension needs (relative paths). */
export function runtimeFiles(manifest) {
  const files = new Set(EXTRA_FILES);
  for (const icon of Object.values(manifest.icons || {})) {
    files.add(icon);
  }
  for (const icon of Object.values((manifest.action && manifest.action.default_icon) || {})) {
    files.add(icon);
  }
  if (manifest.action && manifest.action.default_popup) {
    files.add(manifest.action.default_popup);
  }
  if (manifest.options_ui && manifest.options_ui.page) {
    files.add(manifest.options_ui.page);
  } else if (manifest.options_page) {
    files.add(manifest.options_page);
  }
  for (const cs of manifest.content_scripts || []) {
    for (const f of [...(cs.js || []), ...(cs.css || [])]) {
      files.add(f);
    }
  }
  for (const w of manifest.web_accessible_resources || []) {
    for (const f of w.resources || []) {
      files.add(f);
    }
  }
  return [...files].sort();
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const noZip = process.argv.includes("--no-zip");
  const src = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const manifest = toChromeManifest(src);
  const out = path.join(root, "dist", "chrome");

  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const rel of runtimeFiles(manifest)) {
    const from = path.join(root, rel);
    if (!fs.existsSync(from)) {
      throw new Error("missing file referenced by the Chrome build: " + rel);
    }
    fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
    fs.copyFileSync(from, path.join(out, rel));
  }
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log("built " + path.relative(root, out) + " (v" + manifest.version + ")");

  if (!noZip) {
    const artifacts = path.join(root, "web-ext-artifacts");
    fs.mkdirSync(artifacts, { recursive: true });
    const zip = path.join(artifacts, `joget-skin-chrome-${manifest.version}.zip`);
    fs.rmSync(zip, { force: true });
    try {
      execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: out, stdio: "inherit" });
      console.log("zipped " + path.relative(root, zip));
    } catch (e) {
      console.warn("could not run `zip`; load dist/chrome as an unpacked extension instead (" + e.message + ")");
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
