#!/usr/bin/env node
/**
 * Build a signed, self-hosted Chrome package (.crx, CRX3) plus the update manifest Chrome polls
 * (chrome-updates.xml), for company computers that install Skin for Joget DX by policy
 * (ExtensionInstallForcelist). See docs/19-chrome.md「公司电脑：用策略安装自托管版」.
 *
 *   node scripts/build-crx.mjs --gen-key              # once: create the private key (keep it safe)
 *   node scripts/build-crx.mjs                        # → web-ext-artifacts/joget-skin-chrome-<ver>.crx
 *                                                     #   + web-ext-artifacts/chrome-updates.xml
 *   node scripts/build-crx.mjs --print-id             # just print the extension ID of the key
 *
 * Options:
 *   --key <file>        private key (PEM). Default: $CHROME_CRX_KEY, else
 *                       ~/.config/joget-skin/chrome-crx-key.pem (outside the repo on purpose:
 *                       sign.sh packs the repo folder, and the key must never be published).
 *   --codebase <url>    where the .crx will be downloaded from.
 *                       Default: GitHub release asset for this version.
 *   --update-url <url>  written into the packaged manifest. Default: GitHub Pages chrome-updates.xml.
 *
 * The extension ID comes from the key: keep the same key forever, or every installed copy is orphaned.
 * No dependencies beyond node and `zip` (already needed by build-chrome.mjs).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OWNER = "noowxela";
export const NAME = "joget-skin";
export const PAGES = `https://${OWNER}.github.io/${NAME}`;
export const UPDATE_URL = `${PAGES}/chrome-updates.xml`;
export const DEFAULT_KEY = path.join(os.homedir(), ".config", "joget-skin", "chrome-crx-key.pem");

// --- tiny protobuf writer (only length-delimited fields are needed) ---
function varint(n) {
  const out = [];
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  out.push(n);
  return Buffer.from(out);
}
function field(tag, bytes) {
  return Buffer.concat([varint(tag * 8 + 2), varint(bytes.length), bytes]);
}

/** Public key (SPKI DER) of a PEM private key. */
export function publicKeyDer(privateKeyPem) {
  return crypto.createPublicKey(privateKeyPem).export({ type: "spki", format: "der" });
}

/** Chrome extension ID: first 16 bytes of sha256(SPKI), hex digits mapped 0-f → a-p. */
export function extensionId(spkiDer) {
  const hex = crypto.createHash("sha256").update(spkiDer).digest("hex").slice(0, 32);
  return [...hex].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join("");
}

/**
 * CRX3: "Cr24" | uint32le 3 | uint32le headerLen | CrxFileHeader | zip
 * CrxFileHeader { 2: AsymmetricKeyProof sha256_with_rsa { 1: public_key, 2: signature },
 *                 10000: signed_header_data = SignedData { 1: crx_id (16 bytes) } }
 * signature = RSA-SHA256 over "CRX3 SignedData\0" | uint32le len(signed_header_data) | signed_header_data | zip
 */
export function buildCrx(zipBuf, privateKeyPem) {
  const spki = publicKeyDer(privateKeyPem);
  const crxId = crypto.createHash("sha256").update(spki).digest().subarray(0, 16);
  const signedData = field(1, crxId);
  const len = Buffer.alloc(4);
  len.writeUInt32LE(signedData.length);
  const signature = crypto
    .createSign("sha256")
    .update(Buffer.concat([Buffer.from("CRX3 SignedData\x00", "binary"), len, signedData, zipBuf]))
    .sign(privateKeyPem);
  const header = Buffer.concat([field(2, Buffer.concat([field(1, spki), field(2, signature)])), field(10000, signedData)]);
  const pre = Buffer.alloc(12);
  pre.write("Cr24", 0, "binary");
  pre.writeUInt32LE(3, 4);
  pre.writeUInt32LE(header.length, 8);
  return Buffer.concat([pre, header, zipBuf]);
}

function xmlAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/'/g, "&apos;").replace(/</g, "&lt;");
}

/** The gupdate manifest Chrome fetches from update_url. */
export function updateXml({ id, version, codebase, minChrome }) {
  const min = minChrome ? ` prodversionmin='${xmlAttr(minChrome)}'` : "";
  return `<?xml version='1.0' encoding='UTF-8'?>
<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>
  <app appid='${xmlAttr(id)}'>
    <updatecheck codebase='${xmlAttr(codebase)}' version='${xmlAttr(version)}'${min} />
  </app>
</gupdate>
`;
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function main() {
  const keyPath = arg("--key") || process.env.CHROME_CRX_KEY || DEFAULT_KEY;

  if (process.argv.includes("--gen-key")) {
    if (fs.existsSync(keyPath)) {
      console.error(`key already exists: ${keyPath} (not overwritten; the extension ID depends on it)`);
      process.exit(1);
    }
    const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    fs.mkdirSync(path.dirname(keyPath), { recursive: true, mode: 0o700 });
    fs.writeFileSync(keyPath, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
    console.log(`wrote ${keyPath}\nextension ID: ${extensionId(publicKeyDer(fs.readFileSync(keyPath, "utf8")))}`);
    console.log("Back this file up somewhere safe (password manager). Lose it and installed copies can never update.");
    return;
  }

  if (!fs.existsSync(keyPath)) {
    console.error(`no key at ${keyPath}. Run: node scripts/build-crx.mjs --gen-key  (or pass --key / set CHROME_CRX_KEY)`);
    process.exit(2);
  }
  const keyPem = fs.readFileSync(keyPath, "utf8");
  const id = extensionId(publicKeyDer(keyPem));
  if (process.argv.includes("--print-id")) {
    console.log(id);
    return;
  }

  execFileSync(process.execPath, [path.join(root, "scripts", "build-chrome.mjs"), "--no-zip"], { stdio: "inherit" });
  const dist = path.join(root, "dist", "chrome");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "joget-skin-crx-"));
  try {
    const stage = path.join(tmp, "ext");
    fs.cpSync(dist, stage, { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(stage, "manifest.json"), "utf8"));
    manifest.update_url = arg("--update-url") || UPDATE_URL;
    fs.writeFileSync(path.join(stage, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    const zipPath = path.join(tmp, "ext.zip");
    execFileSync("zip", ["-q", "-r", "-X", zipPath, "."], { cwd: stage, stdio: "inherit" });

    const v = manifest.version;
    const artifacts = path.join(root, "web-ext-artifacts");
    fs.mkdirSync(artifacts, { recursive: true });
    const crxName = `joget-skin-chrome-${v}.crx`;
    fs.writeFileSync(path.join(artifacts, crxName), buildCrx(fs.readFileSync(zipPath), keyPem));
    const codebase = arg("--codebase") || `https://github.com/${OWNER}/${NAME}/releases/download/v${v}/${crxName}`;
    fs.writeFileSync(
      path.join(artifacts, "chrome-updates.xml"),
      updateXml({ id, version: v, codebase, minChrome: manifest.minimum_chrome_version })
    );
    console.log(`built web-ext-artifacts/${crxName} and web-ext-artifacts/chrome-updates.xml`);
    console.log(`extension ID: ${id}`);
    console.log(`policy value: ${id};${manifest.update_url}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
