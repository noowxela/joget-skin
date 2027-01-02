#!/usr/bin/env node
// Checks the generated Chrome build in dist/chrome (run `npm run build:chrome` first):
// every file its manifest references exists, Firefox-only keys are gone, and the version
// matches the Firefox manifest. Works without `zip`, which is missing on some machines.
import fs from 'node:fs';
import path from 'node:path';
const OUT = 'dist/chrome';
const problems = [];
if (!fs.existsSync(path.join(OUT, 'manifest.json'))) {
  console.error(`${OUT}/manifest.json missing; run npm run build:chrome`);
  process.exit(1);
}
const m = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const src = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const refs = new Set();
for (const cs of m.content_scripts ?? []) for (const f of [...(cs.js ?? []), ...(cs.css ?? [])]) refs.add(f);
for (const w of m.web_accessible_resources ?? []) for (const f of w.resources ?? []) refs.add(f);
if (m.action?.default_popup) refs.add(m.action.default_popup);
for (const f of Object.values(m.action?.default_icon ?? {})) refs.add(f);
for (const f of Object.values(m.icons ?? {})) refs.add(f);
if (m.background?.service_worker) refs.add(m.background.service_worker);
for (const f of refs) if (!fs.existsSync(path.join(OUT, f))) problems.push(`dist/chrome/${f} is referenced by the Chrome manifest but missing`);
if (m.browser_specific_settings) problems.push('Chrome manifest still has browser_specific_settings');
if (m.update_url) problems.push('unpacked Chrome manifest must not have update_url (that belongs only in the policy .crx)');
for (const cs of m.content_scripts ?? []) if ('css_origin' in cs) problems.push('Chrome manifest still has css_origin');
if (m.version !== src.version) problems.push(`Chrome manifest version ${m.version} != manifest.json ${src.version}`);
if (problems.length) {
  console.error('Chrome build check failed:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Chrome build OK: v${m.version}, ${refs.size} referenced files present`);
