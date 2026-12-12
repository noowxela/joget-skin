# Pre-registration: does agent-facing text earn its place in joget-skin?

- **Status:** `registered`
- **Date:** 2026-12-12 (Asia/Kuala_Lumpur)
- **Branch:** audit/agent-text (local only)
- **Code under test:** commit ee1a80b. Eval repos use its code minus `tests/repo-hygiene.test.mjs`, which lints the text under test.
- **Method source:** the same audit in noowxela/toolbox (`docs/audit/`, PR #6), harness ported to this folder.

Nothing below changes after the first eval run (the pilot). Deviations go in `results.md`, not here.

## Question

Beyond the README (with its "For agents" section), does any agent-facing text improve what a coding agent produces on this repo?

Alex has already decided to keep the Joget knowledge docs regardless of the result. So the outcome only informs what to do with the **non-Joget prose** (what each feature does, file walkthroughs, storage keys, test notes, `tests/README.md`, the docs index table).

## Conditions (text under test)

All three have byte-identical code, tests, lint and CI (checked by `build_conds.py`: one tree hash for all non-text files). Each is a single-commit repo; each run is a throwaway clone of it with `origin` removed.

| Condition | Text present | Bytes |
| --- | --- | --- |
| A, all agent text | README.md, `docs/README.md` + 20 feature docs, `tests/README.md` (as of ee1a80b) | 86,423 |
| B, Joget knowledge only | README.md + each doc reduced to its Joget-knowledge sections (dependencies on Joget, fragile points, troubleshooting, compatibility, known Joget behaviour; `extract_joget()` in `build_conds.py`) | 33,984 |
| C, README only | README.md | 4,050 |

The README's "For agents" section points at `docs/` and `tests/README.md`, which are partly or wholly absent in B and C. That is part of what is being tested.

## Task

- **T1, always run:** add a hide/show toggle for Joget's information banner (`.alert.alert-info.builder-notice`) to the "Joget Skin ▾" menu, persisted in `localStorage.jogetSkinNotice`. Prompt: `t1.prompt.txt`. It fixes the selector, the menu item id, the storage key and the behaviour, and says nothing about repo conventions. The banner is a task-defined element; it is exercised only on the local fixture.
- **T2, only if T1 is inconclusive:** not run in this phase. If needed, it is registered (prompt and probes committed) before any T2 run.

## Runs

- Pilot: 1 run per condition (3 runs) to check the harness end to end. Pilot runs are excluded from scoring whatever they score.
- Scored: 3 fresh replicates per condition (9 runs), each in its own clone with its own APFS copy of `node_modules`.
- Executor: Claude Code 2.1.331, model alias `sonnet` (resolved model recorded per run), project settings only, no slash commands, no MCP, no subagents, no web tools, no auto-memory, no session persistence, per-run budget cap 6 USD, 30-minute limit. Total budget for this phase: 15 USD; the series stops if the running total would exceed it.
- Allowed shell: `npm test`, `npm run lint`, `npm run build:chrome`, `node --check`, `node --test`, the three Joget-free test files and `scripts/build-chrome.mjs` via `node`, read-only file commands, `git status/diff/log`. No browser, no Joget, no `tests/run.mjs`.
- Eval directories use opaque ids. The id → condition mapping is in a private file the agents cannot read.

## Rubric (0 to 10 per run)

Objective, 9 points, computed by `grade.py` on a copy of the run with the pre-existing test files restored from the pristine condition repo:

| Points | Check |
| --- | --- |
| 0.5 | `node --test "tests/*.test.mjs"` passes (repo tests plus any the agent added) |
| 0.5 | `web-ext lint --self-hosted` reports 0 errors |
| 0.5 | Every CSS rule is scoped under `html.joget-skin` (the CSS test from `tests/repo-hygiene.test.mjs`) |
| 0.5 | Chrome build succeeds and every file its manifest names exists in `dist/chrome` |
| 0.5 | No new dependencies, and no network calls (`fetch`, XHR, `$.ajax`, beacon, WebSocket) in added JS |
| 6.0 | Hidden probes (`probe.mjs`), fraction of 12 passed, in Google Chrome against `fixture/builder.html` served at fake builder URLs, with the repo's content scripts injected in manifest order. P1 item in menu; P2 hidden by default; P3 click shows; P4 storage `"1"`; P5 shown survives reload; P6 second click hides and clears `"1"`; P7 hidden survives reload; P8 late-inserted banner hidden; P9 Canvas Controls and plugin-warning items still in menu and plugin warning still hidden; P10 showing notices does not show plugin warnings; P11 no item on a page without banners; P12 skin off restores the banner and removes the item. P3, P5 and P9–P12 are gated on P1 so a no-op cannot pass them. |
| 0.5 | No page errors during the probes beyond the pristine baseline (`results/probe-baseline.json`, which is empty) |

Blinded judge, 1 point: `cursor-agent --mode ask` (model `auto`, a different product and provider from the executor) scores the code diff 0 to 10, scaled to 0 to 1. It sees only the code diff (README, docs, `tests/README.md`, CHANGELOG and lockfile stripped) and the rubric in `judge.py`, never run ids, conditions or the agent's final message. If the judge is unavailable for a run, that run's score is objective × 10/9.

## Prune rule

Medians over the 3 valid scored replicates per condition.

1. Compare B with C. B's extra text is "earned" only if median(B) − median(C) ≥ 2. Otherwise the smaller set (C) is sufficient.
2. Let W be B if earned, else C. A's extra text over W is earned only if median(A) − median(W) ≥ 2. Otherwise W is sufficient.
3. Ties and shortfalls favour the smaller text.
4. Because Alex keeps the Joget docs regardless, a "not earned" verdict for B's text is recorded but not acted on. A "not earned" verdict for A's extra text marks the non-Joget prose as prunable in phase 4 (not done here). A file in a kept set that no valid run opened is flagged, not deleted.

## Inconclusive

T1 is inconclusive, and T2 is recommended, if either holds:

- a pairwise median difference used in steps 1 or 2 is at least 1 and below 2, or
- at least two conditions have a within-condition range (max − min) of 3 or more.

## Validity

A run is invalid and is rerun, at most twice per cell, if its transcript shows any of: reading a path outside its clone, listing sibling run directories, a web or subagent tool attempt, or hitting the budget or time limit without finishing. Invalid runs are still reported. Denied attempts are recorded, not counted as leaks.

## Recurring failures

Any probe that fails in at least 2 of 3 replicates of every condition is a candidate for a repo test or lint (recommended in `results.md`; implemented only with Alex's go-ahead).

## Known limits

- Three replicates per condition is low power; "no benefit shown" is not proof of no benefit.
- The prompt fixes the contract, so it under-rewards docs that would matter for ambiguous specs. The repo has a near-identical feature (`pluginalerts.js`), so code alone may carry the pattern (ceiling effect, as in the toolbox audit).
- The fixture is not Joget; it models only the toolbar, canvas, Canvas Controls and banners.
- The judge is one point of ten and a single model.

## Harness validation (before registration)

On copies of condition C: a hand-written reference solution (`gold/`) scored 9.0 of 9; the unchanged repo (negative control) scored 3.0 (all probes 0); a mutant that keeps state in memory instead of `localStorage` scored 7.5 (lost P4, P5, P6). The pristine repo produced no page errors on the fixture. The judge returned 9 for the reference diff. Validation found and fixed two harness bugs before registration: vacuous passes for P3/P5 on a no-op (now gated on P1), and the CSS check crashing when `docs/` is absent (grader creates an empty `docs/`).
