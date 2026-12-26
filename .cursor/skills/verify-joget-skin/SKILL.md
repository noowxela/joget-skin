---
name: verify-joget-skin
description: Verify the joget-skin Firefox extension in real Firefox against local Joget builder fixtures. Use after changing content scripts, the toolbar "Joget Skin" menu, hotkeys, canvas controls, or manifest.json.
---

# Verify joget-skin

joget-skin is a Firefox MV3 extension (plus a generated Chrome build) that restyles Joget DX 9 builder and userview pages. There is no server of its own. This skill installs the working tree unpacked into a throwaway Firefox profile, serves small fixtures shaped like Joget builder URLs, and drives the page the way a user would.

All commands run from the repo root. Helper: `node .cursor/skills/verify-joget-skin/scripts/verify.mjs <launch|doctor|drive <feature>|cleanup>`.

Needs: `firefox-esr` (or set `FIREFOX=`), `selenium-webdriver` (default lookup `/workspace/verify-tools/node_modules`, or set `SELENIUM=<dir>`), Node 24, `npm ci` once.

## Launch

```bash
node .cursor/skills/verify-joget-skin/scripts/verify.mjs launch
```

- Copies the repo (minus `node_modules`, `.git`, build output and `.env*`) into `/tmp/verify-joget-skin-run/profile/extensions/joget-skin@alexwoon`.
- Writes `user.js` with `xpinstall.signatures.required=false`, `extensions.autoDisableScopes=0`, `extensions.enabledScopes=15`, so the unsigned copy is enabled.
- Starts `scripts/static-server.mjs` on `127.0.0.1:4380` (override with `PORT`) serving `fixtures/`.
- Fixtures: `fixtures/jw/web/console/app/crm/1/form/builder.html` and `.../process/builder.html`, served at the extensionless paths `.../form/builder` and `.../process/builder`. The path matters: hotkeys only runs on `.../<type>/builder`, canvas controls only on `.../process/builder`.

## Doctor

```bash
node .cursor/skills/verify-joget-skin/scripts/verify.mjs doctor
```

Checks Firefox and selenium exist, the fixture answers 200 `text/html`, every file `manifest.json` references exists, and a real Firefox loads the form builder with `<html class="joget-skin">`. Prints the Firefox version.

## Drive

```bash
node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive builder-skin
node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive tool-menu
node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive hotkeys
node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive canvas-controls
node .cursor/skills/verify-joget-skin/scripts/verify.mjs drive checks
```

Each browser drive starts a fresh headless Firefox on the run profile, opens the fixture, acts, and records JSON plus a screenshot. `checks` runs `npm test` and `npm run lint`. See `features/README.md` for what each feature proves.

Click toolbar buttons with `element.click()` from script, not a WebDriver click: the pointer move makes the menu open on hover, and the click then closes it again.

## Evidence

`/tmp/verify-joget-skin-evidence/`: `<feature>.json` with the observed state and `<feature>*.png` screenshots. Evidence stays after cleanup.

## Cleanup

```bash
node .cursor/skills/verify-joget-skin/scripts/verify.mjs cleanup
```

Stops the fixture server (pid in `/tmp/verify-joget-skin-run/server.pid`), kills any Firefox still using the run profile, deletes `/tmp/verify-joget-skin-run`, and reports whether port 4380 is free and which evidence files remain.

## Helpers

- `scripts/verify.mjs`: the commands above.
- `scripts/static-server.mjs`: static server that maps `/form/builder` to `form/builder.html`.
- `fixtures/`: minimal builder pages (toolbar with Advanced Tools, undo/redo, canvas iframe, Canvas Controls indicator).

## Not covered here

- The toolbar popup (`popup.html`): Firefox automation cannot open `moz-extension://` pages, so the on/off switch, theme, chime and service-worker switches are not driven. Their effect is only seen at defaults (skin on).
- A live Joget: `npm run test:e2e` covers real Joget pages in Chromium with injected scripts, and needs Joget at `localhost:8080`. Run it only when asked.
- Userview pages, process/userview copy, lane reorder, save chime.
