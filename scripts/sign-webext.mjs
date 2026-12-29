// Use web-ext's API with short-lived AMO tokens generated from a single timestamp.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webExt from "web-ext";
import { signAddon } from "web-ext/util/submit-addon";
import { createJWT } from "./amo-download-signed.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export class ShortLivedJwtApiAuth {
  constructor({ apiKey, apiSecret }) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
  }
  async getAuthHeader() {
    return "JWT " + createJWT(this.apiKey, this.apiSecret);
  }
}

export function signWithShortLivedJWT(options, webext = webExt, submit = signAddon) {
  return webext.cmd.sign({
    ...options,
    apiKey: process.env.AMO_JWT_ISSUER,
    apiSecret: process.env.AMO_JWT_SECRET,
  }, {
    submitAddon: (args) => submit({ ...args, ApiAuthClass: ShortLivedJwtApiAuth }),
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const lockPackage = JSON.parse(fs.readFileSync(path.join(root, "node_modules", "web-ext", "package.json"), "utf8"));
    await signWithShortLivedJWT({
      channel: "unlisted",
      sourceDir: ".",
      artifactsDir: "web-ext-artifacts",
      ignoreFiles: process.argv.slice(2),
      webextVersion: lockPackage.version,
    });
  } catch (error) {
    console.error("Web-ext signing failed: " + error.message);
    process.exitCode = 1;
  }
}
