#!/usr/bin/env python3
"""Scorecard + pre-registered rule. usage: report.py <task> [--json]  (pilot runs are excluded)"""
import json, pathlib, statistics, subprocess, sys

HOME = pathlib.Path.home()
EVAL = HOME / "joget-eval"
task = sys.argv[1]
runs = [json.loads(l) for l in (EVAL / "private" / "runs.jsonl").read_text().splitlines() if l.strip()]
runs = [r for r in runs if r["task"] == task and r["label"].startswith("rep")]
blind = json.loads((EVAL / "private" / "blind.json").read_text())
rev = {v: k for k, v in blind.items()}

rows = []
for r in runs:
    rid = r["id"]
    try:
        g = json.loads((EVAL / "grade" / rid / "grade.json").read_text())
        a = json.loads((EVAL / "runs" / rid / "audit.json").read_text())
        m = json.loads((EVAL / "runs" / rid / "meta.json").read_text())
    except Exception:
        continue
    judge = None
    if rid in rev:
        try: judge = json.loads((EVAL / "judge" / rev[rid] / "judge.json").read_text())["score"]
        except Exception: pass
    st = subprocess.run(["git", "status", "--porcelain"], cwd=EVAL / "runs" / rid / "repo", capture_output=True, text=True).stdout.splitlines()
    text_edits = sorted(l[3:] for l in st if l[3:].startswith(("README.md", "docs", "tests/README.md", "CHANGELOG.md")))
    obj = g["objective_score_of_9"]
    total = obj + 0.1 * judge if judge is not None else obj * 10 / 9
    rows.append({"id": rid, "cond": r["cond"], "label": r["label"], "objective": obj, "judge": judge, "score": round(total, 2),
                 "valid": a["valid"], "opened": a["opened"], "searched": a["searched_or_listed_only"], "never": a["never_touched"],
                 "cost": m.get("total_cost_usd"), "seconds": m.get("seconds"), "turns": m.get("num_turns"),
                 "probes": f"{g['probe_passed']}/{g['probe_total']}", "text_edits": text_edits, "denied_external": a.get("denied_external_attempts"), "protected_modified": g["protected_modified"], "components": g["components"]})

def med(c):
    v = [x["score"] for x in rows if x["cond"] == c and x["valid"]]
    return statistics.median(v) if v else None
def rng(c):
    v = [x["score"] for x in rows if x["cond"] == c and x["valid"]]
    return (max(v) - min(v)) if v else None

meds = {c: med(c) for c in "ABC"}
ranges = {c: rng(c) for c in "ABC"}
decision = {}
if all(meds[c] is not None for c in "ABC"):
    b_beats_c = meds["B"] - meds["C"]
    keep_b = b_beats_c >= 2
    winner = "B" if keep_b else "C"
    a_beats_w = meds["A"] - meds[winner]
    keep_a = a_beats_w >= 2
    diffs = [abs(meds["B"] - meds["C"]), abs(meds["A"] - meds[winner])]
    near = any(1 <= d < 2 for d in diffs)
    noisy = sum(1 for c in "ABC" if ranges[c] is not None and ranges[c] >= 3) >= 2
    decision = {"B_minus_C": b_beats_c, "keep_B_extra": keep_b, "winner_after_step1": winner, "A_minus_winner": a_beats_w,
                "keep_A_extra": keep_a, "near_threshold": near, "noisy": noisy, "inconclusive": near or noisy}
out = {"task": task, "medians": meds, "ranges": ranges, "decision": decision, "runs": rows}
if "--json" in sys.argv:
    print(json.dumps(out, indent=1))
else:
    print(f"task {task}")
    for r in sorted(rows, key=lambda x: (x["cond"], x["label"])):
        print(f'{r["cond"]} {r["label"]:8} id={r["id"]} score={r["score"]:5} (obj {r["objective"]}/9, judge {r["judge"]}) valid={r["valid"]} cost=${r["cost"]} {r["seconds"]}s turns={r["turns"]} opened={r["opened"]} text_edits={r["text_edits"]}')
    print("medians", meds, "ranges", ranges)
    print("decision", json.dumps(decision))
