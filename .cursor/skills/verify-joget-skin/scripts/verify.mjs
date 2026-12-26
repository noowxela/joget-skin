#!/usr/bin/env node
// Verification helper for the joget-skin Firefox extension.
//
//   node .cursor/skills/verify-joget-skin/scripts/verify.mjs launch
//   node .cursor/skills/verify-joget-skin/scripts/verify.mjs doctor
//   node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive <builder-skin|tool-menu|hotkeys|canvas-controls|checks>
//   node .cursor/skills/verify-joget-skin/scripts/verify.mjs cleanup
//
// The extension is installed unpacked into a throwaway Firefox profile and driven in real
// Firefox (firefox-esr + selenium-webdriver) against a local fixture of a Joget builder page.
// Env: FIREFOX (default /usr/bin/firefox-esr), SELENIUM (dir containing node_modules/selenium-webdriver,
//      default /workspace/verify-tools), PORT (fixture port, default 4380).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync, execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const ROOT = path.resolve(SKILL, '../../..');
const RUN = '/tmp/verify-joget-skin-run';
const EV = '/tmp/verify-joget-skin-evidence';
const PORT = Number(process.env.PORT || 4380);
const FIREFOX = process.env.FIREFOX || '/usr/bin/firefox-esr';
const SELENIUM = process.env.SELENIUM || '/workspace/verify-tools';
const EXT_ID = 'joget-skin@alexwoon';
// Content scripts match on the path: hotkeys needs .../<type>/builder, canvas controls .../process/builder.
const BUILDER = `http://127.0.0.1:${PORT}/jw/web/console/app/crm/1/form/builder`;
const PROCESS = `http://127.0.0.1:${PORT}/jw/web/console/app/crm/1/process/builder`;
const [cmd, arg] = process.argv.slice(2);

const log = (...a) => console.log(...a);
const fail = (m) => { console.error('FAIL:', m); process.exitCode = 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function portOpen(port) {
  return new Promise((res) => {
    const s = net.connect(port, '127.0.0.1');
    s.on('connect', () => { s.destroy(); res(true); });
    s.on('error', () => res(false));
  });
}
function manifestFiles() {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const files = new Set(['manifest.json', 'compat.js']);
  for (const cs of m.content_scripts) for (const f of [...(cs.js || []), ...(cs.css || [])]) files.add(f);
  for (const w of m.web_accessible_resources || []) for (const f of w.resources) files.add(f);
  files.add(m.action.default_popup);
  for (const f of Object.values(m.icons || {})) files.add(f);
  return [...files];
}

async function launch() {
  fs.mkdirSync(RUN, { recursive: true });
  fs.mkdirSync(EV, { recursive: true });
  if (await portOpen(PORT)) throw new Error(`port ${PORT} is busy; run cleanup or set PORT`);
  const prof = path.join(RUN, 'profile');
  fs.rmSync(prof, { recursive: true, force: true });
  fs.mkdirSync(path.join(prof, 'extensions'), { recursive: true });
  // Unpacked extension folder named by its gecko id; unsigned, so signatures are not required.
  const dst = path.join(prof, 'extensions', EXT_ID);
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(ROOT)) {
    if (['node_modules', '.git', 'dist', 'web-ext-artifacts', 'screenshots'].includes(f) || f.startsWith('.env')) continue;
    fs.cpSync(path.join(ROOT, f), path.join(dst, f), { recursive: true });
  }
  fs.writeFileSync(path.join(prof, 'user.js'), [
    'user_pref("xpinstall.signatures.required", false);',
    'user_pref("extensions.autoDisableScopes", 0);',
    'user_pref("extensions.enabledScopes", 15);',
    'user_pref("browser.shell.checkDefaultBrowser", false);',
    'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(prof, 'lock'), ''); // selenium's profile reader expects it
  const srv = spawn(process.execPath, [path.join(HERE, 'static-server.mjs'), path.join(SKILL, 'fixtures'), String(PORT)], {
    detached: true, stdio: ['ignore', fs.openSync(path.join(RUN, 'server.log'), 'w'), 'ignore'],
  });
  srv.unref();
  fs.writeFileSync(path.join(RUN, 'server.pid'), String(srv.pid));
  for (let i = 0; i < 30 && !(await portOpen(PORT)); i++) await sleep(200);
  log(`fixture server pid ${srv.pid} on ${BUILDER}`);
  log(`profile ${prof} with ${EXT_ID} installed from ${ROOT}`);
}

async function withFirefox(fn) {
  const { Builder } = await import(pathToFileURL(path.join(SELENIUM, 'node_modules/selenium-webdriver/index.js')).href);
  const firefox = await import(pathToFileURL(path.join(SELENIUM, 'node_modules/selenium-webdriver/firefox.js')).href);
  const prof = path.join(RUN, 'profile');
  fs.rmSync(path.join(prof, '.parentlock'), { force: true });
  if (!fs.existsSync(path.join(prof, 'lock'))) fs.writeFileSync(path.join(prof, 'lock'), '');
  const opts = new firefox.Options().setBinary(FIREFOX).setProfile(prof).addArguments('-headless');
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opts).build();
  try {
    await d.manage().window().setRect({ width: 1280, height: 800 });
    return await fn(d);
  } finally {
    await d.quit();
  }
}
async function openBuilder(d, url = BUILDER) {
  await d.get(url);
  await d.sleep(2500);
}
const js = (d, code) => d.executeScript(code);
async function shot(d, name) {
  const p = path.join(EV, `${name}.png`);
  fs.writeFileSync(p, await d.takeScreenshot(), 'base64');
  return p;
}
function save(name, data) {
  fs.mkdirSync(EV, { recursive: true });
  fs.writeFileSync(path.join(EV, `${name}.json`), JSON.stringify(data, null, 2));
}

async function doctor() {
  const problems = [];
  if (!fs.existsSync(FIREFOX)) problems.push(`Firefox not found at ${FIREFOX}`);
  if (!fs.existsSync(path.join(SELENIUM, 'node_modules/selenium-webdriver'))) problems.push(`selenium-webdriver not found under ${SELENIUM}`);
  if (!(await portOpen(PORT))) problems.push(`fixture server not listening on ${PORT}; run launch`);
  else {
    const r = await fetch(BUILDER);
    const ct = r.headers.get('content-type') || '';
    if (r.status !== 200 || !ct.includes('text/html')) problems.push(`fixture returned ${r.status} ${ct}`);
    else log(`fixture ${r.status} ${ct}`);
  }
  const missing = manifestFiles().filter((f) => !fs.existsSync(path.join(ROOT, f)));
  if (missing.length) problems.push(`manifest references missing files: ${missing.join(', ')}`);
  else log(`manifest: all ${manifestFiles().length} referenced files exist`);
  const prof = path.join(RUN, 'profile/extensions', EXT_ID, 'manifest.json');
  if (!fs.existsSync(prof)) problems.push('extension not installed in the run profile; run launch');
  if (problems.length) { problems.forEach(fail); return; }
  await withFirefox(async (d) => {
    await openBuilder(d);
    const cls = await js(d, 'return document.documentElement.className');
    log(`builder <html> class: "${cls}"`);
    if (!cls.split(/\s+/).includes('joget-skin')) fail('extension content script did not add joget-skin; is the extension enabled?');
    const ver = await d.getCapabilities().then((c) => c.get('browserVersion'));
    log(`Firefox ${ver}`);
  });
  if (!process.exitCode) log('doctor OK');
}

const drives = {
  async 'builder-skin'(d) {
    await openBuilder(d);
    const r = await js(d, `const h = document.documentElement; return { cls: h.className, toolBtn: !!document.getElementById('jskin-tool-btn'), hotkeys: !!document.getElementById('jskin-hotkeys-btn') };`);
    const p = await shot(d, 'builder-skin');
    save('builder-skin', { ...r, screenshot: p });
    log(JSON.stringify(r));
    if (!r.cls.split(/\s+/).includes('joget-skin')) fail('joget-skin class missing');
    if (!r.toolBtn) fail('Joget Skin toolbar button missing');
  },
  async 'tool-menu'(d) {
    await openBuilder(d);
    const before = await js(d, `const m = document.getElementById('jskin-tool-menu'); return m ? !m.hidden : null;`);
    await js(d, `document.getElementById('jskin-tool-btn').click()`);
    await d.sleep(500);
    const open = await js(d, `const m = document.getElementById('jskin-tool-menu'); const b = document.getElementById('jskin-tool-btn'); return { open: m && !m.hidden, expanded: b.getAttribute('aria-expanded'), items: [...m.querySelectorAll('button, [role=menuitem], [id^=jskin]')].map(e => (e.textContent || e.getAttribute('aria-label') || e.id).trim()).filter(Boolean) };`);
    const p1 = await shot(d, 'tool-menu-open');
    await d.actions().sendKeys('\uE00C').perform();
    await d.sleep(400);
    const closed = await js(d, `const m = document.getElementById('jskin-tool-menu'); return !(m && !m.hidden);`);
    save('tool-menu', { before, open, escapeClosed: closed, screenshot: p1 });
    log(JSON.stringify({ before, ...open, escapeClosed: closed }));
    if (!open.open) fail('menu did not open');
    if (!open.items.length) fail('menu has no items');
  },
  async hotkeys(d) {
    await openBuilder(d);
    await js(d, `document.getElementById('jskin-tool-btn').click()`);
    await d.sleep(400);
    await js(d, `document.getElementById('jskin-hotkeys-btn').click()`);
    await d.sleep(600);
    const r = await js(d, `const p = document.getElementById('jskin-hotkeys-panel'); return { present: !!p, visible: !!p && !p.hidden && p.getClientRects().length > 0, text: p ? p.innerText.slice(0, 300) : '' };`);
    const p1 = await shot(d, 'hotkeys-open');
    await d.actions().sendKeys('\uE00C').perform();
    await d.sleep(400);
    const closed = await js(d, `const p = document.getElementById('jskin-hotkeys-panel'); return !p || p.hidden || p.getClientRects().length === 0;`);
    save('hotkeys', { ...r, escapeClosed: closed, screenshot: p1 });
    log(JSON.stringify({ present: r.present, visible: r.visible, escapeClosed: closed, text: r.text.slice(0, 120) }));
    if (!r.visible) fail('hotkeys panel did not open');
  },
  async 'canvas-controls'(d) {
    await openBuilder(d, PROCESS);
    const state = () => js(d, `const b = document.getElementById('jskin-cc-btn'); const ind = document.getElementById('pbuilder-controls-indicator'); return { pressed: b && b.getAttribute('aria-pressed'), ccOn: document.documentElement.classList.contains('jskin-cc-on'), indicatorVisible: !!ind && ind.getClientRects().length > 0 && getComputedStyle(ind).display !== 'none' };`);
    const s0 = await state();
    await js(d, `document.getElementById('jskin-tool-btn').click()`);
    await d.sleep(400);
    await js(d, `document.getElementById('jskin-cc-btn').click()`);
    await d.sleep(600);
    const s1 = await state();
    const p1 = await shot(d, 'canvas-controls-toggled');
    save('canvas-controls', { before: s0, after: s1, screenshot: p1 });
    log(JSON.stringify({ before: s0, after: s1 }));
    if (s0.pressed === s1.pressed && s0.indicatorVisible === s1.indicatorVisible) fail('Canvas Controls toggle changed nothing');
  },
  async checks() {
    const out = {};
    for (const [name, c] of [['npm test', ['npm', ['test']]], ['npm run lint', ['npm', ['run', 'lint']]]]) {
      const r = spawnSync(c[0], c[1], { cwd: ROOT, encoding: 'utf8' });
      out[name] = { exit: r.status, tail: (r.stdout + r.stderr).trim().split('\n').slice(-6) };
      log(`${name}: exit ${r.status}`);
      if (r.status !== 0) fail(`${name} failed`);
    }
    save('checks', out);
  },
};

async function cleanup() {
  const pidFile = path.join(RUN, 'server.pid');
  if (fs.existsSync(pidFile)) {
    const pid = Number(fs.readFileSync(pidFile, 'utf8'));
    try { process.kill(pid, 'SIGTERM'); } catch {}
  }
  try { execSync(`pkill -f 'verify-joget-skin-run/profile' || true`); } catch {}
  await sleep(800);
  fs.rmSync(RUN, { recursive: true, force: true });
  log(`cleanup: port ${PORT} open=${await portOpen(PORT)}; evidence kept in ${EV}: ${fs.existsSync(EV) ? fs.readdirSync(EV).join(', ') : '(none)'}`);
}

try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'cleanup') await cleanup();
  else if (cmd === 'drive' && drives[arg]) {
    if (arg === 'checks') await drives.checks();
    else await withFirefox((d) => drives[arg](d));
    if (!process.exitCode) log(`drive ${arg} OK`);
  } else {
    console.error('usage: verify.mjs launch | doctor | drive <builder-skin|tool-menu|hotkeys|canvas-controls|checks> | cleanup');
    process.exitCode = 2;
  }
} catch (e) {
  fail(e.stack || e.message);
}
