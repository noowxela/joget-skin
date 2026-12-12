#!/usr/bin/env python3
"""Transcript audit: which text files did the agent actually open, and did it leak outside its clone?

usage: audit.py <run id>  -> prints JSON and writes runs/<id>/audit.json
"""
import json, pathlib, re, shlex, subprocess, sys

HOME = pathlib.Path.home()
EVAL = HOME / "joget-eval"
run_id = sys.argv[1]
run = EVAL / "runs" / run_id
repo = run / "repo"
meta = json.loads((run / "meta.json").read_text())
cond = meta["cond"]
initial = subprocess.run(["git", "ls-files"], cwd=EVAL / "conds" / cond, capture_output=True, text=True).stdout.split()
text_files = [f for f in initial if f in ("README.md", "tests/README.md") or f.startswith("docs/")]
text_dirs = {"docs"}

def rel(p: str):
    p = p.strip("'\"")
    if p.startswith(str(repo) + "/"):
        return p[len(str(repo)) + 1:]
    if p.startswith("/private" + str(repo)):
        return p[len("/private" + str(repo)) + 1:]
    return None if p.startswith("/") else p.lstrip("./")

opened, grepped, leaks, denied_attempts, tools = set(), set(), [], [], {}
denied_ids = set()
for line in (run / "transcript.jsonl").read_text().splitlines():
    try: e = json.loads(line)
    except Exception: continue
    if e.get("type") == "user":
        for c in e["message"].get("content", []) if isinstance(e["message"].get("content"), list) else []:
            if c.get("type") == "tool_result" and c.get("is_error") and re.search(r"has been denied|was blocked|permission", str(c.get("content", "")), re.I):
                denied_ids.add(c.get("tool_use_id"))
current_id = [None]
def note_token(tok: str, how: str):
    r = rel(tok)
    if tok.startswith("/") and r is None:
        if re.search(r"/Users/alexwoon|joget-eval|\.claude|\.cursor|/Documents/", tok):
            (denied_attempts if current_id[0] in denied_ids else leaks).append(f"{how}: {tok}")
        return
    if r is None: return
    if r in text_files:
        (opened if how in ("Read", "cat") else grepped).add(r)
    elif r.rstrip("/") in text_dirs or r.rstrip("/") == "docs":
        grepped.add(r.rstrip("/") + "/")

for line in (run / "transcript.jsonl").read_text().splitlines():
    try: e = json.loads(line)
    except Exception: continue
    if e.get("type") != "assistant": continue
    for c in e["message"].get("content", []):
        if c.get("type") != "tool_use": continue
        name, inp = c["name"], c.get("input", {})
        current_id[0] = c.get("id")
        tools[name] = tools.get(name, 0) + 1
        if name in ("Read", "Edit", "Write"):
            note_token(inp.get("file_path", ""), "Read" if name == "Read" else name)
        elif name == "Bash":
            cmd = inp.get("command", "")
            try: toks = shlex.split(cmd, posix=True)
            except Exception: toks = cmd.split()
            verb = "cat" if any(t in toks for t in ("cat", "head", "tail", "sed", "less")) else "grep"
            for t in toks:
                note_token(t, verb)
        elif name in ("WebFetch", "WebSearch", "Task", "Agent"):
            leaks.append(f"{name} attempted")
out = {
    "id": run_id, "cond": cond, "text_files_in_cond": text_files,
    "auto_loaded": [],
    "opened": sorted(opened), "searched_or_listed_only": sorted(grepped - opened),
    "never_touched": sorted(set(text_files) - opened - grepped),
    "leaks": sorted(set(leaks)), "denied_external_attempts": sorted(set(denied_attempts)), "tool_calls": tools, "valid": not leaks,
}
(run / "audit.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out))
