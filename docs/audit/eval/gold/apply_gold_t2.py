#!/usr/bin/env python3
"""Apply the T2 reference solution to a repo copy. usage: apply_gold_t2.py <repo> [--main-only]

--main-only builds the mutant used to validate the scorer (no canvas iframe listener).
"""
import json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
repo = pathlib.Path(sys.argv[1])
src = (HERE / "macredo.js").read_text()
if "--main-only" in sys.argv:
    src = src.replace("  frames();\n  new MutationObserver", "  // mutant: no iframe\n  void frames;\n  void new MutationObserver")
    src = src.replace(".observe(document.body, { childList: true, subtree: true });", ";")
(repo / "macredo.js").write_text(src)

mp = repo / "manifest.json"
m = json.loads(mp.read_text())
for cs in m["content_scripts"]:
    if "hotkeys.js" in cs.get("js", []):
        cs["js"].insert(cs["js"].index("hotkeys.js") + 1, "macredo.js")
mp.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")

hk = repo / "hotkeys.js"
t = hk.read_text()
t = t.replace('isMac ? "重做（Mac 上要按 Control，⌘⇧Z 不会触发）" : "重做"', 'isMac ? "重做（Joget Skin 让 ⌘⇧Z 也能用）" : "重做"', 1)
hk.write_text(t)
print("gold t2 applied", "(main-only mutant)" if "--main-only" in sys.argv else "")
