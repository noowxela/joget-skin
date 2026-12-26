# Skin applied on a builder page

With the extension enabled and default settings, a Joget builder page gets the skin: `<html>` has class `joget-skin`, and the toolbar shows the "Joget Skin" button.

## Sub-features

- `content.js` adds `joget-skin` at document start (storage `jogetSkinEnabled`, default on).
- `toolmenu.js` adds `#jskin-tool-btn` to `#builderToolbar`.
- On a `.../<type>/builder` path, `#jskin-hotkeys-btn` exists (it is moved into the menu).

## How to get to it (user POV)

Install the extension, open any Joget app builder, for example `/jw/web/console/app/crm/1/form/builder`. The page looks decluttered and the toolbar has a "Joget Skin ▾" button.

## Driving it with Firefox

`drive builder-skin` opens `http://127.0.0.1:4380/jw/web/console/app/crm/1/form/builder` and reads `document.documentElement.className`, `#jskin-tool-btn` and `#jskin-hotkeys-btn`. Pass: class list contains `joget-skin` and the tool button exists.

## Gotchas

- The fixture must be served as HTML. A file without an extension is sent as `application/octet-stream` and Firefox does not render it.
- Use `127.0.0.1`, not `localhost`.
- The class is added asynchronously after `storage.local.get`; the drive waits 2.5 s after load.
