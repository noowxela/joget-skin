# Canvas Controls toggle

In the Process Builder, the extension hides Joget's "Canvas Controls" indicator by default. The "Joget Skin" menu has an entry that shows or hides it.

## Sub-features

- `#jskin-cc-btn` has `aria-pressed` reflecting the state.
- `<html>` gets `jskin-cc-on` while shown.
- `#pbuilder-controls-indicator` becomes visible when shown.

## How to get to it (user POV)

Open a process builder (`.../process/builder`), open "Joget Skin ▾", click the Canvas Controls entry.

## Driving it with Firefox

`drive canvas-controls` opens `http://127.0.0.1:4380/jw/web/console/app/crm/1/process/builder`, records `aria-pressed`, `jskin-cc-on` and indicator visibility, opens the menu, clicks `#jskin-cc-btn`, and records them again. Pass: the state changes.

## Gotchas

- `canvasctl.js` only runs on `.../process/builder` paths.
- Default is hidden, so the first click shows the indicator.
