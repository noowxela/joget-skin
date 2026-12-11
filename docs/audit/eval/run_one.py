#!/usr/bin/env python3
"""Run one isolated Claude Code replicate.

usage: run_one.py <task> <cond A|B|C> <label> [--budget USD] [--timeout SEC]
Creates ~/joget-eval/runs/<opaque id>/ with repo/ (single-commit clone, origin removed),
transcript.jsonl and meta.json. The mapping id -> (task, cond, label) goes to private/runs.jsonl.
"""
import json, os, pathlib, secrets, shutil, subprocess, sys, time

HOME = pathlib.Path.home()
EVAL = HOME / "joget-eval"
HERE = pathlib.Path(__file__).resolve().parent

task, cond, label = sys.argv[1:4]
budget = "6"
timeout_s = 1800
args = sys.argv[4:]
for i, a in enumerate(args):
    if a == "--budget": budget = args[i + 1]
    if a == "--timeout": timeout_s = int(args[i + 1])

run_id = secrets.token_hex(6)
run = EVAL / "runs" / run_id
repo = run / "repo"
run.mkdir(parents=True)
subprocess.run(["git", "clone", "-q", "--no-hardlinks", str(EVAL / "conds" / cond), str(repo)], check=True)
subprocess.run(["git", "remote", "remove", "origin"], cwd=repo, check=True)
# fresh dependencies: APFS clone of the pristine condition's node_modules (not tracked by git)
subprocess.run(["cp", "-c", "-R", str(EVAL / "conds" / cond / "node_modules"), str(repo / "node_modules")], check=True)

with open(EVAL / "private" / "runs.jsonl", "a") as f:
    f.write(json.dumps({"id": run_id, "task": task, "cond": cond, "label": label}) + "\n")

prompt = (HERE / f"{task}.prompt.txt").read_text()
deny = [
    "WebFetch", "WebSearch", "Task", "Agent",
    "Read(//Users/alexwoon/.cursor/**)", "Read(//Users/alexwoon/.claude/**)",
    "Read(//Users/alexwoon/Documents/**)", "Read(//Users/alexwoon/joget-eval/private/**)",
    "Read(//Users/alexwoon/joget-eval/conds/**)", "Read(//Users/alexwoon/joget-eval/grade/**)",
    "Read(//Users/alexwoon/joget-eval/judge/**)",
]
allow = ["Read", "Edit", "Write",
    "Bash(npm test:*)", "Bash(npm run lint:*)", "Bash(npm run build:chrome:*)",
    "Bash(node --check:*)", "Bash(node --test:*)", "Bash(node tests/chrome-build.test.mjs:*)",
    "Bash(node tests/pages.test.mjs:*)", "Bash(node tests/updates-json.test.mjs:*)", "Bash(node scripts/build-chrome.mjs:*)",
    "Bash(ls:*)", "Bash(find:*)", "Bash(grep:*)", "Bash(rg:*)", "Bash(cat:*)", "Bash(head:*)", "Bash(tail:*)",
    "Bash(wc:*)", "Bash(mkdir:*)", "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(cd:*)",
]
settings = run / "settings.json"
settings.write_text(json.dumps({"permissions": {"deny": deny, "allow": allow}}))

env = dict(os.environ, CLAUDE_CODE_DISABLE_AUTO_MEMORY="1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1")
cmd = ["claude", "-p", prompt, "--model", "sonnet", "--setting-sources", "project",
       "--settings", str(settings), "--disable-slash-commands", "--strict-mcp-config",
       "--no-session-persistence", "--max-budget-usd", budget, "--permission-mode", "default",
       "--output-format", "stream-json", "--verbose"]
t0 = time.time()
with open(run / "transcript.jsonl", "w") as out, open(run / "stderr.txt", "w") as err:
    try:
        p = subprocess.run(cmd, cwd=repo, env=env, stdout=out, stderr=err, timeout=timeout_s)
        rc = p.returncode
    except subprocess.TimeoutExpired:
        rc = "timeout"
meta = {"id": run_id, "task": task, "cond": cond, "label": label, "rc": rc, "seconds": round(time.time() - t0)}
for line in open(run / "transcript.jsonl"):
    try:
        e = json.loads(line)
    except Exception:
        continue
    if e.get("type") == "result":
        meta.update({k: e.get(k) for k in ("total_cost_usd", "num_turns", "is_error", "terminal_reason", "result")})
        meta["usage"] = e.get("usage")
        meta["permission_denials"] = e.get("permission_denials")
    if e.get("type") == "system" and e.get("subtype") == "init":
        meta["model"] = e.get("model"); meta["tools"] = e.get("tools"); meta["skills"] = e.get("skills")
        meta["mcp_servers"] = e.get("mcp_servers"); meta["agents"] = e.get("agents")
(run / "meta.json").write_text(json.dumps(meta, indent=1))
print(run_id, rc, meta.get("total_cost_usd"), meta.get("num_turns"), meta["seconds"], "s")
