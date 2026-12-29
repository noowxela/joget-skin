// Restore helpers removed in domutils 4 that cheerio 1.2 still requires.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
const required = ["isTag", "isCDATA", "isText", "isComment", "isDocument", "hasChildren", "findOneChild"];

for (const key of Object.keys(lock.packages)) {
  if (key !== "node_modules/domutils" && !key.endsWith("/node_modules/domutils")) continue;
  const dir = path.join(root, key);
  if (!fs.existsSync(path.join(dir, "package.json"))) continue;
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  if (!pkg.version.startsWith("4.")) throw new Error("Unexpected domutils version: " + pkg.version);
  const entry = path.join(dir, "dist", "index.js");
  const current = await import(pathToFileURL(entry).href);
  const missing = required.filter((name) => typeof current[name] !== "function");
  if (missing.length === 0) continue;
  const lines = [""];
  for (const name of missing) {
    if (name === "findOneChild") {
      lines.push("export function findOneChild(test, nodes) { return nodes.find(test); }");
    } else {
      lines.push('export { ' + name + ' } from "domhandler";');
    }
  }
  fs.appendFileSync(entry, lines.join("\n") + "\n");
}
