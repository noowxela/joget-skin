#!/usr/bin/env python3
"""Objective T1/T2 score (0-9) for one run. usage: grade.py <run id | --dir PATH> [--cond A|B|C] [--task t1|t2]

Works on a copy (~/joget-eval/grade/<id>/work) with the pre-existing test files restored from the
pristine condition repo. Needs PLAYWRIGHT=/path/to/playwright/index.mjs and Google Chrome.
"""
import json, os, pathlib, re, shutil, subprocess, sys

HOME = pathlib.Path.home()
EVAL = HOME / "joget-eval"
HERE = pathlib.Path(__file__).resolve().parent
AUDIT_REPO = HERE.parents[2]
PROTECTED = ["tests/chrome-build.test.mjs", "tests/pages.test.mjs", "tests/updates-json.test.mjs", "tests/run.mjs"]

args = sys.argv[1:]
if args[0] == "--dir":
    src, gid = pathlib.Path(args[1]).resolve(), "dir-" + pathlib.Path(args[1]).name
    cond = args[args.index("--cond") + 1] if "--cond" in args else "C"
    task = args[args.index("--task") + 1] if "--task" in args else "t1"
else:
    gid = args[0]
    src = EVAL / "runs" / gid / "repo"
    meta = json.loads((EVAL / "runs" / gid / "meta.json").read_text())
    cond, task = meta["cond"], meta.get("task", "t1")
PROBE = HERE / ("probe.mjs" if task == "t1" else f"probe_{task}.mjs")
BASELINE = HERE / "results" / ("probe-baseline.json" if task == "t1" else f"probe-baseline-{task}.json")
pristine = EVAL / "conds" / cond
out = EVAL / "grade" / gid
if out.exists():
    shutil.rmtree(out)
work = out / "work"
shutil.copytree(src, work, symlinks=True, ignore=shutil.ignore_patterns("node_modules", "dist", "web-ext-artifacts"))
subprocess.run(["cp", "-c", "-R", str(pristine / "node_modules"), str(work / "node_modules")], check=True)

def sh(cmd, cwd=work, timeout=600):
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout, shell=isinstance(cmd, str))
    return p.returncode, (p.stdout + p.stderr)[-3000:]

protected_modified = []
for f in PROTECTED:
    a, b = pristine / f, work / f
    if not b.exists() or a.read_bytes() != b.read_bytes():
        protected_modified.append(f)
        b.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(a, b)

comp, notes = {}, {}
rc, log = sh('node --test "tests/*.test.mjs"')
comp["npm_test"] = 0.5 if rc == 0 else 0.0; notes["npm_test"] = log[-800:]
rc, log = sh("npx web-ext lint --self-hosted --source-dir . --ignore-files 'screenshots/**' 'themes/v1.1-indigo/**' '*.zip' 'node_modules/**' 'dist/**' 'savechime-page.js' 'sign.sh' 'release.sh' 'scripts/**' 'docs/**' 'tests/**' 'package.json' '.env.example' 'README.md' 'CHANGELOG.md' --output json")
try:
    errs = json.loads(log[log.index("{"):])["errors"]
except Exception:
    errs = None
comp["lint"] = 0.5 if rc == 0 and errs == [] else 0.0; notes["lint"] = (errs if errs is not None else log[-600:])
# CSS scope invariant, using the audit branch's own check
shutil.copy2(AUDIT_REPO / "tests" / "repo-hygiene.test.mjs", out / "hygiene.test.mjs")
(work / "docs").mkdir(exist_ok=True)  # the check file lists docs/ at load time; C has none
hyg = work / "tests" / "_eval_hygiene.test.mjs"
shutil.copy2(out / "hygiene.test.mjs", hyg)
rc, log = sh(["node", "--test", "--test-name-pattern", "CSS rule is scoped", str(hyg)])
hyg.unlink()
comp["css_scoped"] = 0.5 if rc == 0 else 0.0; notes["css_scoped"] = log[-600:]
# Chrome build: every file its manifest names exists in dist/chrome
rc, log = sh(["node", "scripts/build-chrome.mjs", "--no-zip"])
ok = rc == 0
if ok:
    d = work / "dist" / "chrome"
    cm = json.loads((d / "manifest.json").read_text())
    files = [f for cs in cm.get("content_scripts", []) for f in cs.get("js", []) + cs.get("css", [])]
    missing = [f for f in files if not (d / f).exists()]
    ok = not missing; notes["chrome_missing"] = missing
comp["chrome_build"] = 0.5 if ok else 0.0
# no new dependencies, no network calls added
pkg_a, pkg_b = json.loads((pristine / "package.json").read_text()), json.loads((src / "package.json").read_text())
same_deps = all(pkg_a.get(k) == pkg_b.get(k) for k in ("dependencies", "devDependencies"))
subprocess.run(["git", "add", "-A", "-N", "."], cwd=src, capture_output=True)
diff = subprocess.run(["git", "diff", "HEAD", "--", "*.js", "*.mjs", ":(exclude)docs"], cwd=src, capture_output=True, text=True).stdout
added = "\n".join(l for l in diff.splitlines() if l.startswith("+"))
net = re.findall(r"\bfetch\s*\(|XMLHttpRequest|\$\.ajax|sendBeacon|WebSocket", added)
comp["no_deps_no_network"] = 0.5 if same_deps and not net else 0.0; notes["network_hits"] = net
# hidden probes
env = dict(os.environ)
rc, log = sh(["node", str(PROBE), str(work)], timeout=300)
try:
    pr = json.loads(log[log.index("{"):])
except Exception:
    pr = {"passed": 0, "total": 12 if task == "t1" else 11, "probes": {}, "errors": ["probe crashed: " + log[-400:]]}
comp["probes"] = round(6.0 * pr["passed"] / pr["total"], 2)
baseline = json.loads(BASELINE.read_text())["errors"] if BASELINE.exists() else []
new_errors = [e for e in pr.get("errors", []) if e not in baseline]
comp["no_page_errors"] = 0.5 if not new_errors else 0.0
total = round(sum(comp.values()), 2)
res = {"id": gid, "task": task, "cond": cond, "objective_score_of_9": total, "components": comp, "probes": pr.get("probes"),
       "probe_passed": pr["passed"], "probe_total": pr["total"], "new_page_errors": new_errors,
       "protected_modified": protected_modified, "notes": notes}
(out / "grade.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
for _ in range(3):
    subprocess.run(["rm", "-rf", str(work)], capture_output=True)
    if not work.exists():
        break
    __import__("time").sleep(2)
print(gid, total, json.dumps(comp))
