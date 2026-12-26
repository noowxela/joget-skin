# Shortcut list panel

"快捷键" in the "Joget Skin" menu opens a panel listing Joget's own builder shortcuts (Ctrl + S save, Ctrl + Z undo, and so on).

## Sub-features

- Panel `#jskin-hotkeys-panel` opens from `#jskin-hotkeys-btn`.
- Escape closes the panel.
- Only active while the skin is on.

## How to get to it (user POV)

On a builder or App Composer page, open "Joget Skin ▾" and click 快捷键.

## Driving it with Firefox

`drive hotkeys` opens the form builder fixture, opens the menu, clicks `#jskin-hotkeys-btn` from script, and checks the panel is present and visible and reads its text. Escape should hide it. Pass: panel visible with shortcut text.

## Gotchas

- `hotkeys.js` checks `location.pathname` against `/web/console/app/<app>/<ver>/<type>/builder`. The fixture path must include `<type>/builder`.
