// node tests/crx.test.mjs — CRX3 packing and chrome-updates.xml (scripts/build-crx.mjs). No browser needed.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildCrx, extensionId, publicKeyDer, updateXml } from "../scripts/build-crx.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

function readVarint(b, i) {
  let n = 0;
  let s = 1;
  let x;
  do {
    x = b[i++];
    n += (x & 0x7f) * s;
    s *= 128;
  } while (x & 0x80);
  return [n, i];
}
function parse(b) {
  const f = {};
  let i = 0;
  while (i < b.length) {
    let k;
    let l;
    [k, i] = readVarint(b, i);
    assert.equal(k & 7, 2, "only length-delimited fields expected");
    [l, i] = readVarint(b, i);
    (f[Math.floor(k / 8)] ??= []).push(b.subarray(i, i + l));
    i += l;
  }
  return f;
}

const pem = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
const zip = Buffer.from("PK\x05\x06" + "\0".repeat(18), "binary"); // empty zip
const crx = buildCrx(zip, pem);

test("CRX3 magic, version and trailing zip", () => {
  assert.equal(crx.subarray(0, 4).toString("binary"), "Cr24");
  assert.equal(crx.readUInt32LE(4), 3);
  const hl = crx.readUInt32LE(8);
  assert.ok(crx.subarray(12 + hl).equals(zip));
});

test("header has one RSA proof and signed data whose crx_id matches the key", () => {
  const hl = crx.readUInt32LE(8);
  const hdr = parse(crx.subarray(12, 12 + hl));
  assert.deepEqual(Object.keys(hdr).sort(), ["10000", "2"]);
  const proof = parse(hdr[2][0]);
  assert.ok(proof[1][0].equals(publicKeyDer(pem)));
  const crxId = parse(hdr[10000][0])[1][0];
  assert.ok(crxId.equals(crypto.createHash("sha256").update(publicKeyDer(pem)).digest().subarray(0, 16)));
});

test("signature verifies over the CRX3 signed payload", () => {
  const hl = crx.readUInt32LE(8);
  const hdr = parse(crx.subarray(12, 12 + hl));
  const proof = parse(hdr[2][0]);
  const sd = hdr[10000][0];
  const len = Buffer.alloc(4);
  len.writeUInt32LE(sd.length);
  const data = Buffer.concat([Buffer.from("CRX3 SignedData\x00", "binary"), len, sd, zip]);
  const pub = crypto.createPublicKey({ key: proof[1][0], format: "der", type: "spki" });
  assert.ok(crypto.createVerify("sha256").update(data).verify(pub, proof[2][0]));
});

test("extension ID is 32 letters a-p and stable for the key", () => {
  const id = extensionId(publicKeyDer(pem));
  assert.match(id, /^[a-p]{32}$/);
  assert.equal(id, extensionId(publicKeyDer(pem)));
});

test("update manifest names the app, version, codebase and minimum Chrome", () => {
  const xml = updateXml({ id: "abcdefghijklmnopabcdefghijklmnop", version: "1.4.10", codebase: "https://x/y.crx?a=1&b=2", minChrome: "111" });
  assert.match(xml, /<gupdate xmlns='http:\/\/www\.google\.com\/update2\/response' protocol='2\.0'>/);
  assert.match(xml, /<app appid='abcdefghijklmnopabcdefghijklmnop'>/);
  assert.match(xml, /codebase='https:\/\/x\/y\.crx\?a=1&amp;b=2' version='1\.4\.10' prodversionmin='111'/);
});

test("policy .crx carries update_url; unpacked dist/chrome and joget-skin-chrome.zip do not", () => {
  const keyDir = fs.mkdtempSync(path.join(os.tmpdir(), "joget-skin-crx-key-"));
  const keyPath = path.join(keyDir, "test.pem");
  fs.writeFileSync(keyPath, pem, { mode: 0o600 });
  try {
    execFileSync(process.execPath, [path.join(root, "scripts", "build-chrome-release.mjs")], { cwd: root, stdio: "pipe" });
    const unpacked = JSON.parse(fs.readFileSync(path.join(root, "dist", "chrome", "manifest.json"), "utf8"));
    assert.equal(unpacked.update_url, undefined, "dist/chrome must not have update_url");
    const zipManifest = JSON.parse(execFileSync("unzip", ["-p", path.join(root, "web-ext-artifacts", "joget-skin-chrome.zip"), "manifest.json"], { encoding: "utf8" }));
    assert.equal(zipManifest.update_url, undefined, "joget-skin-chrome.zip must not have update_url");

    execFileSync(process.execPath, [path.join(root, "scripts", "build-crx.mjs"), "--key", keyPath], { cwd: root, stdio: "pipe" });
    const afterCrx = JSON.parse(fs.readFileSync(path.join(root, "dist", "chrome", "manifest.json"), "utf8"));
    assert.equal(afterCrx.update_url, undefined, "building the .crx must not write update_url into dist/chrome");
    const zipAfter = JSON.parse(execFileSync("unzip", ["-p", path.join(root, "web-ext-artifacts", "joget-skin-chrome.zip"), "manifest.json"], { encoding: "utf8" }));
    assert.equal(zipAfter.update_url, undefined, "building the .crx must not rewrite the unpacked zip");

    const version = afterCrx.version;
    const crxPath = path.join(root, "web-ext-artifacts", `joget-skin-chrome-${version}.crx`);
    const crxBuf = fs.readFileSync(crxPath);
    const headerLen = crxBuf.readUInt32LE(8);
    const zipBuf = crxBuf.subarray(12 + headerLen);
    const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "joget-skin-crx-extract-"));
    try {
      const zipPath = path.join(extractDir, "ext.zip");
      fs.writeFileSync(zipPath, zipBuf);
      const packed = JSON.parse(execFileSync("unzip", ["-p", zipPath, "manifest.json"], { encoding: "utf8" }));
      assert.equal(packed.update_url, "https://noowxela.github.io/joget-skin/chrome-updates.xml");
    } finally {
      fs.rmSync(extractDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(keyDir, { recursive: true, force: true });
  }
});

if (failed) {
  process.exitCode = 1;
}
