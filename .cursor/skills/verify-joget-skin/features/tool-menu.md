# "Joget Skin" toolbar menu

The toolbar button "Joget Skin ▾" opens a dropdown that gathers the extension's builder tools (shortcut list, Canvas Controls, copy tools, plugin alerts).

## Sub-features

- Click toggles the menu; `aria-expanded` follows.
- The menu is moved to `document.body` so `#top-panel { overflow: hidden }` does not clip it.
- Escape closes it.

## How to get to it (user POV)

On a builder page, click "Joget Skin ▾" in the top toolbar, or hover it.

## Driving it with Firefox

`drive tool-menu` records whether `#jskin-tool-menu` is hidden, clicks `#jskin-tool-btn` from script, then reads `hidden`, `aria-expanded` and the item labels. Then it presses Escape and checks the menu is hidden again. Pass: menu opens, has at least one item.

## Gotchas

- A WebDriver click moves the pointer onto the button first; hover opens the menu and the click closes it. Use a script click.
- On the bare fixture path `.../crm/1/builder.html` the menu opens empty, because hotkeys and the other tools only run on `.../<type>/builder` paths.
- On the form builder fixture the only item is 快捷键; Canvas Controls appears only on the process builder.
