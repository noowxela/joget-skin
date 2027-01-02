#!/usr/bin/env node
/**
 * Build the Chrome asset for GitHub Releases: web-ext-artifacts/joget-skin-chrome.zip
 * = the unpacked Chrome build (dist/chrome) + "Update Skin for Joget DX.command" (Mac updater).
 * The file name has no version on purpose, so the updater can always fetch
 * https://github.com/noowxela/joget-skin/releases/latest/download/joget-skin-chrome.zip
 * The Chrome Web Store upload stays web-ext-artifacts/joget-skin-chrome-<ver>.zip (npm run build:chrome),
 * without the updater. Used by release.sh. See docs/19-chrome.md「Mac：双击更新」.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ASSET = "joget-skin-chrome.zip";
export const UPDATER = "Update Skin for Joget DX.command";

execFileSync(process.execPath, [path.join(root, "scripts", "build-chrome.mjs"), "--no-zip"], { stdio: "inherit" });

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "joget-skin-chrome-release-"));
try {
  const stage = path.join(tmp, "ext");
  fs.cpSync(path.join(root, "dist", "chrome"), stage, { recursive: true });
  const updater = path.join(stage, UPDATER);
  fs.copyFileSync(path.join(root, "scripts", "chrome-updater-mac.command"), updater);
  fs.chmodSync(updater, 0o755); // zip keeps the mode, so the file stays double-clickable on a Mac
  const out = path.join(root, "web-ext-artifacts", ASSET);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.rmSync(out, { force: true });
  execFileSync("zip", ["-q", "-r", "-X", out, "."], { cwd: stage, stdio: "inherit" });
  const packed = JSON.parse(fs.readFileSync(path.join(stage, "manifest.json"), "utf8"));
  if (packed.update_url) {
    throw new Error(`${ASSET} must not contain update_url; that field belongs only in the policy-installed .crx`);
  }
  const v = packed.version;
  console.log(`built web-ext-artifacts/${ASSET} (v${v}, with "${UPDATER}")`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
