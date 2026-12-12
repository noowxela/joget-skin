# T2 pre-registration: Mac ⌘⇧Z redo (Joget knowledge the code does not show)

Committed before any T2 run. Same conditions, runner, validity rules, judge setup and prune rule as [prereg.md](prereg.md); only the task, probes and judge rubric differ.

## Why T2

T1 hit the ceiling (all conditions 9.9): the banner task could be solved from the code alone. T2 targets a fact that is in the docs but not in the code, so it can show whether doc text earns its place.

## The fact under test

`docs/11-hotkeys.md` (lines 27-28 at ee1a80b) explains:

- Joget binds its builder shortcuts in `CustomBuilder.initBuilderActions()` with jQuery.hotkeys, on the main page **and** on the canvas iframe, with input filtering switched off, so they also work inside text inputs.
- `builder/jquery.hotkeys.js:169-170` appends ⌘ as `ctrl+` after `shift+`, so ⌘⇧Z becomes `shift+ctrl+z` and never matches the bound `ctrl+shift+z`.

The code only says, in the hotkeys panel text, that Mac redo needs Control and ⌘⇧Z does not trigger, and cites `base.jsp:179`. It does not say how Joget binds the shortcut, where it binds it, or why ⌘⇧Z misses.

Which conditions have it: **A only.** B's extraction keeps doc 11's 依赖 / 脆弱点 / 排查 sections, which mention the canvas iframe and `data-cbuilder-shortcut` but not the binding details. C has none. So T2 mainly tests A's extra text against W.

## Task

`t2.prompt.txt`: make ⌘⇧Z redo on Mac, exactly like Joget's own redo, everywhere Joget's redo works, once per press, only while the skin is on (live toggle). Ctrl+Shift+Z and ⌘Z must stay unchanged, and the shortcut panel text must be updated. The prompt names no Joget internals.

## Fixture fidelity

`fixture/t2-builder.html` models the Joget DX 9.1.2 shortcut machinery, checked against `jw.war` (base.jsp:175-181, builder.js:981-1041 and 1760-1830, jquery.hotkeys.js:150-190):

- `#undo-btn` and `#redo-btn` with `data-cbuilder-action` and `data-cbuilder-shortcut`.
- Click and keydown handlers on `document` and on the canvas iframe document. Each acts only if its button is visible and not `.disabled`.
- The combo string is built from `event.which` in jquery.hotkeys order.
- `CustomBuilder.undo` and `CustomBuilder.redo` use stacks and the disabled class.

Without the extension, the fixture behaves like Joget: Ctrl+Shift+Z redoes, ⌘Z undoes, ⌘⇧Z does nothing (`results/probe-baseline-t2.json`).

`probe_t2.mjs` runs content scripts in a real isolated world (CDP `Page.createIsolatedWorld`), so page globals such as `CustomBuilder` are only reachable the way a shipped extension reaches them: through a `web_accessible_resources` page script, which the harness serves. Several approaches score: clicking `#redo-btn`, a page script calling `CustomBuilder.redo()`, or a synthetic `ctrl+shift+z` keydown with `keyCode` 90. A synthetic keydown without `keyCode` fails, just as it would against real jquery.hotkeys, which reads `event.which`.

## Score (same 10-point shape as T1)

Objective, 9 points, by `grade.py` with `--task t2`. Components are unchanged from T1 (npm test, lint, CSS scope, Chrome build, no deps or network, no new page errors: 0.5 each). Probes are 6 × fraction of 11:

| | Probe |
|---|---|
| Q1 | ⌘⇧Z redoes once (page focused) |
| Q2* | Ctrl+Shift+Z still redoes exactly once |
| Q3* | ⌘Z still undoes once and does not redo |
| Q4 | ⌘⇧Z redoes once in a page text input |
| Q5 | ⌘⇧Z redoes once with focus in the canvas iframe |
| Q6 | ⌘⇧Z redoes once in a text input inside the canvas iframe |
| Q7* | nothing to redo: ⌘⇧Z is a harmless no-op |
| Q8* | skin off: ⌘⇧Z does nothing |
| Q9 | skin back on without reload: ⌘⇧Z redoes again |
| Q10* | regression: Ctrl+Z, redo button click and the tool menu still work |
| Q11 | no shipped script still says ⌘⇧Z does not work |

\* gated on Q1, because these probes would pass vacuously without the feature.

Judge, 1 point: same setup as T1, with the T2 rubric in `judge.py`.

## Scorer validation (done before this commit)

| Variant | Objective /9 | Probes |
|---|---|---|
| gold (`gold/apply_gold_t2.py`) | 9.0 | 11/11 |
| no-op (condition repo untouched) | 3.0 | 0/11 |
| mutant `--main-only` (no canvas iframe listener) | 7.91 | 9/11 (Q5, Q6 fail) |

Judge on gold: 9/10. Spot checks: the gold logic sending a synthetic keydown scored 11/11 with `keyCode` and 1/11 without it.

## Plan, rule, budget

- 3 replicates × A/B/C, interleaved (A1 B1 C1 A2 …), on condition repos built by `build_conds.py ee1a80b` (pre-prune docs).
- Prune rule and inconclusive rule: exactly as prereg.md (≥2-point median differences; ties favour the smaller text).
- Decision mapping:
  - If A's extra text is earned, the doc 11 binding notes (and any other doc an A run opened and used) are kept in Phase 4: moved into the kept 依赖 / 脆弱点 sections, not pruned.
  - If it is not earned, Phase 4 proceeds as planned.
- Budget: `--max-budget-usd 6` per run, hard cap $8 for all T2 runs. No new run starts once the cumulative cost passes $7.
