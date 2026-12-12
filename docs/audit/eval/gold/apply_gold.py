#!/usr/bin/env python3
"""Apply the T1 reference solution to a repo copy. usage: apply_gold.py <repo> [--no-persist]

--no-persist builds the mutant used to validate the scorer (state kept in memory, not localStorage).
"""
import json, pathlib, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
repo = pathlib.Path(sys.argv[1])
src = (HERE / "notice.js").read_text()
if "--no-persist" in sys.argv:
    src = src.replace('const isOn = () => localStorage.getItem(KEY) === "1";', 'let mem = false;\n  const isOn = () => mem;')
    src = src.replace('const setOn = (v) => localStorage.setItem(KEY, v ? "1" : "0");', "const setOn = (v) => { mem = v; };")
(repo / "notice.js").write_text(src)

mp = repo / "manifest.json"
m = json.loads(mp.read_text())
for cs in m["content_scripts"]:
    if "pluginalerts.js" in cs.get("js", []):
        cs["js"].append("notice.js")
mp.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")

tm = repo / "toolmenu.js"
t = tm.read_text()
t = t.replace('"jskin-pa-group", ', '"jskin-pa-group", "jskin-notice-group", ', 1)
tm.write_text(t)

css = repo / "builder.css"
css.write_text(css.read_text() + """
/* ---------- information banners (notice.js) ---------- */
html.joget-skin:not(.jskin-notice-on):has(#builderToolbar) .alert.builder-notice {
  display: none !important;
}
html.joget-skin #jskin-notice-group .btn i {
  margin-right: 4px;
}
""")
print("gold applied", "(no-persist mutant)" if "--no-persist" in sys.argv else "")
