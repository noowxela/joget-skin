// Download an already signed XPI from AMO. Credentials come only from the environment.
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const AMO_ORIGIN = "https://addons.mozilla.org";
const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function createJWT(issuer, secret, now = Date.now()) {
  if (!issuer || !secret) throw new Error("AMO_JWT_ISSUER / AMO_JWT_SECRET are required.");
  const iat = Math.floor(now / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const body = encode({ alg: "HS256", typ: "JWT" }) + "." +
    encode({ iss: issuer, jti: randomUUID(), iat, exp: iat + 60 });
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return body + "." + signature;
}

async function authenticatedGet(url, { issuer, secret, fetchImpl }) {
  let current = new URL(url, AMO_ORIGIN);
  for (let redirects = 0; redirects <= 5; redirects++) {
    if (current.protocol !== "https:" || current.username || current.password) {
      throw new Error("AMO returned an unsafe download URL.");
    }
    const headers = {};
    if (current.origin === AMO_ORIGIN) {
      headers.Authorization = "JWT " + createJWT(issuer, secret);
      headers.Accept = "application/json";
    }
    const response = await fetchImpl(current.href, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(60000),
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) throw new Error("AMO redirect has no location.");
      current = new URL(location, current);
      continue;
    }
    return response;
  }
  throw new Error("Too many redirects from AMO.");
}

// Returns null when this version is not available as a signed unlisted XPI.
export async function downloadSigned({
  root = defaultRoot,
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const issuer = env.AMO_JWT_ISSUER;
  const secret = env.AMO_JWT_SECRET;
  if (!issuer || !secret) throw new Error("AMO_JWT_ISSUER / AMO_JWT_SECRET are required.");
  const manifest = JSON.parse(await fs.readFile(path.join(root, "manifest.json"), "utf8"));
  const id = manifest.browser_specific_settings?.gecko?.id ?? manifest.applications?.gecko?.id;
  const version = manifest.version;
  if (!id || typeof version !== "string" || !/^[0-9A-Za-z.*]+$/.test(version)) {
    throw new Error("manifest.json must contain an extension ID and a valid version.");
  }
  const auth = { issuer, secret, fetchImpl };
  const endpoint = AMO_ORIGIN + "/api/v5/addons/addon/" + encodeURIComponent(id) +
    "/versions/" + encodeURIComponent("v" + version) + "/";
  const response = await authenticatedGet(endpoint, auth);
  if (response.status === 404) {
    await response.body?.cancel();
    return null;
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("AMO version lookup failed: HTTP " + response.status + ".");
  }
  const detail = await response.json();
  if (detail.version !== version) throw new Error("AMO returned a different extension version.");
  if (detail.channel !== "unlisted") throw new Error("AMO version is not an unlisted add-on.");
  const file = detail.file;
  if (!file || file.status !== "public" || !file.url) return null;

  const initial = new URL(file.url, AMO_ORIGIN);
  if (initial.origin !== AMO_ORIGIN) throw new Error("AMO returned an unexpected download host.");
  const download = await authenticatedGet(initial.href, auth);
  if (!download.ok) {
    await download.body?.cancel();
    throw new Error("AMO signed XPI download failed: HTTP " + download.status + ".");
  }
  const data = Buffer.from(await download.arrayBuffer());
  const hash = createHash("sha256").update(data).digest("hex");
  if (!file.hash || file.hash !== "sha256:" + hash) {
    throw new Error("Downloaded XPI does not match the AMO SHA-256 hash.");
  }

  const require = createRequire(import.meta.url);
  const webextRequire = createRequire(require.resolve("web-ext"));
  const JSZip = webextRequire("jszip");
  const zip = await JSZip.loadAsync(data);
  const packedManifest = zip.file("manifest.json");
  if (!packedManifest) throw new Error("Downloaded XPI has no manifest.json.");
  const packed = JSON.parse((await packedManifest.async("string")).replace(/^\uFEFF/, ""));
  const packedId = packed.browser_specific_settings?.gecko?.id ?? packed.applications?.gecko?.id;
  if (packed.version !== version || packedId !== id) {
    throw new Error("Downloaded XPI does not match the local extension ID and version.");
  }
  if (!zip.file("META-INF/mozilla.rsa") && !zip.file("META-INF/cose.sig")) {
    throw new Error("Downloaded XPI does not contain a Mozilla signature.");
  }

  const dir = path.join(root, "web-ext-artifacts");
  await fs.mkdir(dir, { recursive: true });
  const dest = path.join(dir, "amo-signed-" + version + ".xpi");
  const tempDir = await fs.mkdtemp(path.join(dir, ".amo-download-"));
  try {
    const temp = path.join(tempDir, "download.xpi");
    await fs.writeFile(temp, data);
    await fs.rename(temp, dest);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
  return dest;
}

function isMain(metaUrl) {
  return Boolean(process.argv[1]) && metaUrl === pathToFileURL(path.resolve(process.argv[1])).href;
}

if (isMain(import.meta.url)) {
  try {
    const dest = await downloadSigned();
    if (dest) {
      console.log("Signed XPI downloaded from AMO: " + path.relative(process.cwd(), dest));
    } else {
      console.log("No signed XPI for this version is available on AMO.");
      // Distinct exit code: signing may continue, or the original error is preserved.
      process.exitCode = 3;
    }
  } catch (error) {
    console.error("AMO download failed: " + error.message);
    process.exitCode = 1;
  }
}
