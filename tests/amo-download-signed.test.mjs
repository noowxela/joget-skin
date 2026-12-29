import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash, createHmac } from "node:crypto";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createJWT, downloadSigned } from "../scripts/amo-download-signed.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const JSZip = createRequire(require.resolve("web-ext"))("jszip");
const env = { AMO_JWT_ISSUER: "test-issuer", AMO_JWT_SECRET: "test-secret" };
const manifest = {
  manifest_version: 3,
  name: "Test",
  version: "1.4.8",
  browser_specific_settings: { gecko: { id: "test@example.com" } },
};
const decode = (part) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
const sha = (data) => "sha256:" + createHash("sha256").update(data).digest("hex");

test("AMO JWT uses HS256, a unique jti, and a lifetime within 300 seconds", () => {
  const now = 1800000000999;
  const token = createJWT(env.AMO_JWT_ISSUER, env.AMO_JWT_SECRET, now);
  const [h, p, sig] = token.split(".");
  assert.equal(decode(h).alg, "HS256");
  const payload = decode(p);
  assert.equal(payload.iss, env.AMO_JWT_ISSUER);
  assert.equal(payload.iat, 1800000000);
  assert.ok(payload.exp > payload.iat);
  assert.ok(payload.exp - payload.iat <= 300);
  assert.equal(typeof payload.jti, "string");
  assert.ok(payload.jti.length > 0);
  assert.notEqual(payload.jti, decode(createJWT(env.AMO_JWT_ISSUER, env.AMO_JWT_SECRET, now).split(".")[1]).jti);
  assert.equal(sig, createHmac("sha256", env.AMO_JWT_SECRET).update(h + "." + p).digest("base64url"));
  assert.throws(() => createJWT("", "secret"), /required/);
});

async function fixture(t, options = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "joget-amo-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, "manifest.json"), JSON.stringify(manifest));
  const zip = new JSZip();
  zip.file("manifest.json", JSON.stringify({ ...manifest, ...options.packed }));
  if (options.signed !== false) zip.file("META-INF/mozilla.rsa", "test signature");
  const data = await zip.generateAsync({ type: "nodebuffer" });
  const url = "https://addons.mozilla.org/firefox/downloads/file/1/test.xpi";
  const detail = {
    version: manifest.version,
    channel: "unlisted",
    file: { status: options.status ?? "public", url, hash: sha(data) },
  };
  const calls = [];
  const fetchImpl = async (input, init) => {
    calls.push({ url: String(input), headers: init.headers });
    if (String(input).includes("/api/v5/")) {
      if (options.lookupStatus) return new Response(null, { status: options.lookupStatus });
      return Response.json(detail);
    }
    if (options.redirect && String(input) === url) {
      return new Response(null, { status: 302, headers: { location: options.redirect } });
    }
    return new Response(options.corrupt ? Buffer.from("corrupt") : data);
  };
  return { root, data, calls, detail, run: () => downloadSigned({ root, env, fetchImpl }) };
}

test("downloads an existing signed XPI with fresh authentication for each request", async (t) => {
  const f = await fixture(t);
  const dest = await f.run();
  assert.equal(dest, path.join(f.root, "web-ext-artifacts", "amo-signed-1.4.8.xpi"));
  assert.deepEqual(await fs.readFile(dest), f.data);
  assert.equal(f.calls[0].url, "https://addons.mozilla.org/api/v5/addons/addon/test%40example.com/versions/v1.4.8/");
  assert.equal(f.calls.length, 2);
  for (const call of f.calls) assert.match(call.headers.Authorization, /^JWT /);
  assert.notEqual(f.calls[0].headers.Authorization, f.calls[1].headers.Authorization);
});

test("returns null for missing or pending versions without writing an XPI", async (t) => {
  for (const options of [{ lookupStatus: 404 }, { status: "unreviewed" }, { status: "disabled" }]) {
    const f = await fixture(t, options);
    assert.equal(await f.run(), null);
    assert.deepEqual(await fs.readdir(f.root), ["manifest.json"]);
  }
});

test("rejects authentication errors, corrupt files, wrong versions, and unsigned files", async (t) => {
  for (const [options, error] of [
    [{ lookupStatus: 401 }, /HTTP 401/],
    [{ corrupt: true }, /SHA-256/],
    [{ packed: { version: "1.4.7" } }, /does not match/],
    [{ signed: false }, /signature/],
    [{ redirect: "http://example.com/file.xpi" }, /unsafe/],
  ]) {
    const f = await fixture(t, options);
    await assert.rejects(f.run(), error);
    assert.deepEqual(await fs.readdir(f.root), ["manifest.json"]);
  }
});

test("does not forward AMO credentials to a redirected storage host", async (t) => {
  const f = await fixture(t, { redirect: "https://storage.example.com/file.xpi" });
  assert.ok(await f.run());
  assert.match(f.calls[1].headers.Authorization, /^JWT /);
  assert.equal(f.calls[2].url, "https://storage.example.com/file.xpi");
  assert.equal(f.calls[2].headers.Authorization, undefined);
});

test("signing wrapper supplies short-lived tokens to web-ext", async (t) => {
  const { signWithShortLivedJWT } = await import("../scripts/sign-webext.mjs");
  const oldIssuer = process.env.AMO_JWT_ISSUER;
  const oldSecret = process.env.AMO_JWT_SECRET;
  process.env.AMO_JWT_ISSUER = env.AMO_JWT_ISSUER;
  process.env.AMO_JWT_SECRET = env.AMO_JWT_SECRET;
  t.after(() => {
    if (oldIssuer === undefined) delete process.env.AMO_JWT_ISSUER;
    else process.env.AMO_JWT_ISSUER = oldIssuer;
    if (oldSecret === undefined) delete process.env.AMO_JWT_SECRET;
    else process.env.AMO_JWT_SECRET = oldSecret;
  });
  let checked = false;
  const fakeWebExt = {
    cmd: {
      sign: (params, hooks) => hooks.submitAddon({ apiKey: params.apiKey, apiSecret: params.apiSecret }),
    },
  };
  await signWithShortLivedJWT({}, fakeWebExt, async ({ ApiAuthClass, ...args }) => {
    const header = await new ApiAuthClass(args).getAuthHeader();
    const payload = decode(header.slice(4).split(".")[1]);
    assert.equal(payload.iss, env.AMO_JWT_ISSUER);
    assert.equal(payload.exp - payload.iat, 60);
    checked = true;
  });
  assert.ok(checked);
});

test("sign.sh recovers existing signed files and preserves upload state on failure", async (t) => {
  const f = await fixture(t);
  await fs.copyFile(path.join(repo, "sign.sh"), path.join(f.root, "sign.sh"));
  await fs.mkdir(path.join(f.root, "scripts"));
  await fs.mkdir(path.join(f.root, "bin"));
  await fs.writeFile(path.join(f.root, ".env"), ["AMO_JWT_ISSUER=test-issuer", "AMO_JWT_SECRET=test-secret", ""].join("\n"));
  const fakeNode = path.join(f.root, "bin", "node");
  await fs.writeFile(fakeNode, [
    "#!/usr/bin/env bash",
    'echo "$1" >> "$CALLS"',
    'if [ "$1" = scripts/amo-download-signed.mjs ]; then',
    '  if [ -f "$ROOT_TEST/download-count" ]; then exit "$SECOND_DOWNLOAD"; fi',
    '  touch "$ROOT_TEST/download-count"',
    '  exit "$FIRST_DOWNLOAD"',
    'fi',
    'exit "$SIGN_STATUS"',
    "",
  ].join("\n"), { mode: 0o755 });

  const cases = [
    { first: 0, sign: 1, second: 3, exit: 0, calls: ["amo-download-signed.mjs"] },
    { first: 3, sign: 0, second: 3, exit: 0, calls: ["amo-download-signed.mjs", "sign-webext.mjs"] },
    { first: 3, sign: 7, second: 0, exit: 0, calls: ["amo-download-signed.mjs", "sign-webext.mjs", "amo-download-signed.mjs"] },
    { first: 3, sign: 7, second: 3, exit: 7, calls: ["amo-download-signed.mjs", "sign-webext.mjs", "amo-download-signed.mjs"] },
    { first: 1, sign: 7, second: 1, exit: 7, calls: ["amo-download-signed.mjs", "sign-webext.mjs", "amo-download-signed.mjs"] },
  ];
  for (const c of cases) {
    await fs.writeFile(path.join(f.root, ".amo-upload-uuid"), "saved-upload");
    await fs.rm(path.join(f.root, "download-count"), { force: true });
    await fs.writeFile(path.join(f.root, "calls"), "");
    const result = spawnSync("bash", [path.join(f.root, "sign.sh")], {
      encoding: "utf8",
      env: {
        PATH: path.join(f.root, "bin") + path.delimiter + process.env.PATH,
        CALLS: path.join(f.root, "calls"),
        ROOT_TEST: f.root,
        FIRST_DOWNLOAD: String(c.first),
        SECOND_DOWNLOAD: String(c.second),
        SIGN_STATUS: String(c.sign),
      },
    });
    assert.equal(result.status, c.exit, result.stderr);
    const calls = (await fs.readFile(path.join(f.root, "calls"), "utf8")).trim().split("\n").map(p => path.basename(p));
    assert.deepEqual(calls, c.calls);
    if (c.exit === 0) {
      await assert.rejects(fs.access(path.join(f.root, ".amo-upload-uuid")));
    } else {
      assert.equal(await fs.readFile(path.join(f.root, ".amo-upload-uuid"), "utf8"), "saved-upload");
    }
    assert.ok(!(result.stdout + result.stderr).includes(env.AMO_JWT_SECRET));
  }
});
