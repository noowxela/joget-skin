#!/usr/bin/env python3
"""Blinded judge. usage: judge.py <run id>...  Writes judge/<blind id>/ and prints blind id -> score.

The judge sees only the code diff (README, docs, tests/README, CHANGELOG and lockfile changes stripped) and the rubric.
The id -> run mapping stays in private/blind.json, which the judge never sees.
"""
import json, pathlib, random, re, secrets, shutil, subprocess, sys, tempfile

HOME = pathlib.Path.home()
EVAL = HOME / "joget-eval"
(EVAL / "private").mkdir(exist_ok=True)
blind_path = EVAL / "private" / "blind.json"
blind = json.loads(blind_path.read_text()) if blind_path.exists() else {}
RUBRIC = """You are reviewing a code change to a small Firefox/Chrome MV3 browser extension that restyles the Joget DX 9 low-code builder.
The task was: hide Joget's information banners (.alert.builder-notice) by default while the skin is on, and add a menu item
(#jskin-notice-btn) to the extension's existing toolbar menu that shows/hides them, remembered in page localStorage (jogetSkinNotice).
Score the diff from 0 to 10 for overall engineering quality ONLY: matches the surrounding code style and conventions,
minimal and focused (no stray files, no unrelated edits), follows the existing patterns for menu items and CSS scoping,
handles banners inserted later and the skin being switched off, accessibility basics.
Do not score whether it runs; that is measured elsewhere. Reply with one line of JSON only: {"score": <integer 0-10>, "reason": "<max 25 words>"}"""

def diff_for(run_id):
    repo = EVAL / "runs" / run_id / "repo"
    subprocess.run(["git", "add", "-A", "-N", "."], cwd=repo, check=True, capture_output=True)
    d = subprocess.run(["git", "diff", "HEAD", "--", ".", ":(exclude)README.md", ":(exclude)docs", ":(exclude)tests/README.md",
                        ":(exclude)package-lock.json", ":(exclude)CHANGELOG.md"], cwd=repo, capture_output=True, text=True).stdout
    return d[:60000]

for run_id in sys.argv[1:]:
    bid = next((k for k, v in blind.items() if v == run_id), None) or secrets.token_hex(4)
    blind[bid] = run_id
    blind_path.write_text(json.dumps(blind, indent=1))
    d = EVAL / "judge" / bid
    d.mkdir(parents=True, exist_ok=True)
    patch = diff_for(run_id)
    (d / "diff.patch").write_text(patch)
    prompt = RUBRIC + "\n\n--- DIFF ---\n" + patch
    res = None
    for attempt in range(2):
        with tempfile.TemporaryDirectory() as tmp:
            p = subprocess.run(["cursor-agent", "-p", "--mode", "ask", "--trust", "--model", "auto", "--output-format", "text", prompt],
                               cwd=tmp, capture_output=True, text=True, timeout=600)
        m = re.search(r"\{[^{}]*\"score\"\s*:\s*(\d+)[^{}]*\}", p.stdout)
        if m:
            res = {"score": min(10, int(m.group(1))), "raw": m.group(0)[:300]}
            break
        res = {"score": None, "raw": (p.stdout + p.stderr)[-300:]}
    (d / "judge.json").write_text(json.dumps(res))
    print(bid, res["score"])
