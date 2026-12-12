# Phase 3 results: T1 agent-text ablation on joget-skin

- **Status:** `final`
- **Date:** 2026-12-12 (Asia/Kuala_Lumpur)
- **Pre-registration:** `prereg.md`, committed in 7c46716 before the first run
- **Raw data:** `results/t1/<condition>-<label>-<run id>/` (meta, transcript audit, grade, blinded judge, judged diff), `results/t1-scorecard.json`
- **Task:** hide / show the `.alert.builder-notice` banner from the "Joget Skin ▾" menu, persisted in `localStorage.jogetSkinNotice`
- **Executor:** Claude Code 2.1.331, resolved model `claude-sonnet-5-5`. **Judge:** `cursor-agent --mode ask`, model `auto`, diff only.

## Scorecard

Pilot runs (1 per condition, each 9.0 of 9 objective) are excluded as registered.

| Run | Cond | Score | Objective (of 9) | Probes | Judge (of 10) | Turns | Seconds | Cost (USD) | Text files opened |
|---|---|---|---|---|---|---|---|---|---|
| rep1-A | A | 9.9 | 9.0 | 12/12 | 9 | 13 | 46 | 0.19 | README.md, docs/18 |
| rep2-A | A | 9.9 | 9.0 | 12/12 | 9 | 25 | 71 | 0.27 | docs/18, docs/20, docs/README.md |
| rep3-A | A | 9.9 | 9.0 | 12/12 | 9 | 14 | 48 | 0.20 | docs/18, tests/README.md |
| rep1-B | B | 9.9 | 9.0 | 12/12 | 9 | 15 | 53 | 0.21 | docs/18 |
| rep2-B | B | 9.8 | 9.0 | 12/12 | 8 | 13 | 47 | 0.19 | docs/18, docs/20 |
| rep3-B | B | 9.9 | 9.0 | 12/12 | 9 | 16 | 55 | 0.24 | docs/20 |
| rep1-C | C | 9.9 | 9.0 | 12/12 | 9 | 13 | 43 | 0.18 | README.md |
| rep2-C | C | 9.8 | 9.0 | 12/12 | 8 | 11 | 44 | 0.18 | README.md |
| rep3-C | C | 9.9 | 9.0 | 12/12 | 9 | 13 | 44 | 0.17 | none |

Score = objective + judge/10.

| Condition | Median | Range | Text bytes | Scored cost | Mean time |
|---|---|---|---|---|---|
| A, all agent text | 9.9 | 0.0 | 86,423 | $0.66 | 55 s |
| B, Joget knowledge only | 9.9 | 0.1 | 33,984 | $0.63 | 52 s |
| C, README only | 9.9 | 0.1 | 4,050 | $0.53 | 44 s |

## Rule outcome (prereg, applied mechanically)

1. B − C = 0.0, below the 2-point bar. B's extra text is not earned; C is sufficient. (Alex keeps the Joget docs regardless, so this is recorded, not acted on.)
2. W = C. A − C = 0.0, below the bar. A's extra text (the non-Joget prose, `tests/README.md`, the docs index) is **not earned**.
3. Both differences are below 1 and no range reaches 3, so T1 is conclusive under the registered definition. T2 is not triggered.

## What the runs show

- **Ceiling effect.** All 9 scored runs passed 12/12 probes, lint, tests, the Chrome build and the CSS-scope check. Only the judge moved (8 or 9). The repo's existing code carries the pattern: a near-identical feature (`pluginalerts.js`, `canvasctl.js`) plus the "For agents" README was enough for every run. As in the toolbox audit, this task cannot show a benefit that only appears on harder or more ambiguous work.
- **Agents learned the pattern from code, then docs were a pointer.** All 9 judged diffs have the same shape: four files (`builder.css`, `manifest.json`, `toolmenu.js` and one new content script), the new script registered in `manifest.json`, its group added to `toolmenu.js`'s `MENU_ORDER`, and the CSS added under `html.joget-skin`, which is the `pluginalerts.js` pattern. Text opened: in A, `docs/18-tool-menu.md` 3 of 3, `docs/20-plugin-alerts.md` 1 of 3, README 1 of 3, `docs/README.md` 1 of 3, `tests/README.md` 1 of 3. In B only the two neighbouring docs were opened (and in B `docs/18` is a title-only stub, 68 bytes, so it carried no information). In C, README was opened in 2 of 3 and not at all in the third, and that run scored the same.
- **Text cost a little, not a lot.** A cost 24% more than C and took 25% longer (medians of turns 14 vs 13, but one A run used 25 turns). The A runs with docs open sometimes widened scope: rep2-A edited `docs/20-plugin-alerts.md` and `docs/README.md` (unrequested upkeep). The excluded A pilot added a new `docs/21-notice-banner.md`. Neither lowered the score.
- **Judge saturated.** The judge gave 8 or 9 to every diff and 9 to the reference solution, so it separated nothing. The two 8s (one B, one C) cited a minor `MENU_ORDER` formatting nit.
- **Agents hit the tool allowlist but recovered.** 1 to 4 shell commands per run were denied (for example heredoc-driven Python edits); every run then used Edit/Write and finished.

## Docs

Never opened in any scored A run (18 files): `docs/01` to `docs/17` and `docs/19`. Opened at least once: README.md, `docs/18-tool-menu.md`, `docs/20-plugin-alerts.md`, `docs/README.md`, `tests/README.md`.

Candidate prunable non-Joget prose (recommendation only; nothing was changed in this phase):
- The "what it does", "files", "storage keys" and "test" prose of each feature doc, `tests/README.md`, and the docs index tables. The one-task evidence is that conditions B and C, which lack them, scored the same.
- Caveat: one task is weak evidence. Docs 01 to 17 and 19 were not exercised at all by T1 (the task touched the menu and banner area), so "never opened" is not evidence they are useless. The pruning verdict rests on A vs C scoring the same on a task that A's text could have helped with, and did not.
- Keep (Alex's decision, and not contradicted by this data): the Joget dependency / fragile-point / troubleshooting sections, and README with "For agents".

## T2 (run after Alex's go-ahead, 2026-12-12)

Design and validation: [prereg-t2.md](prereg-t2.md), committed before any run.

- Task: make ⌘⇧Z redo on Mac. It needs a doc 11 fact that the code does not show: Joget binds `ctrl+shift+z` with jQuery.hotkeys on the page and the canvas iframe, inputs included, and ⌘ becomes `shift+ctrl+z`.
- That fact is in A only.
- Probes ran in a real isolated world against a fixture modelled on jw.war 9.1.2.

| Cond | rep1 | rep2 | rep3 | Median | Range |
|---|---|---|---|---|---|
| A (all text) | 9.8 | 9.9 | 9.8 | **9.8** | 0.1 |
| B (Joget sections) | 9.9 | 9.8 | 9.8 | **9.8** | 0.1 |
| C (README only) | 9.8 | 9.8 | 9.8 | **9.8** | 0.0 |

- Objective score: 9.0/9 and 11/11 probes in every run. Judge scores: 8 or 9.
- Every run used the same mechanism: swallow ⌘⇧Z in the capture phase on the page and the same-origin canvas iframe, then dispatch a synthetic `ctrl+shift+z` keydown with `keyCode` 90.
- That is the one dispatch form that works with jquery.hotkeys, which reads `event.which`. The C runs got there from the code alone: the hotkeys panel text, `frameDocs()` in `hotkeys.js`, and the clash list.

Rule outcome:

- B − C = 0.0, so B's extra text is not earned.
- A − C = 0.0, so A's extra text is not earned.
- Conclusive: no difference reached 1, and no range reached 3.

Docs opened:

- `docs/11-hotkeys.md`: A 1/3, B 2/3.
- Two A runs and one B run opened no docs at all.
- Six of the nine runs edited doc 11's shortcut table to match the change.

Reading:

- T2 also hit the ceiling. The code here is commented densely enough (Joget source refs and pitfalls inline) that a strong agent recovers the Joget behaviour without the docs.
- This does not show the Joget docs are useless. It shows that for these two tasks they were not needed.
- Per prereg rule 4 and Alex's decision, the Joget dependency, fragile-point and troubleshooting sections stay.
- Doc 11's binding notes stay too: they are Joget knowledge, kept regardless of this result.

Cost:

- 9 runs, $2.58 (largest $0.46), within the $8 T2 cap.
- Judge calls went through cursor-agent and report no per-call cost.
- No usage-limit hits, no reruns, no invalid runs, no denied external attempts.

T2 deviations:

- The Mac went offline during the first gold judge check (validation only, before registration). It was rerun with the same result: 9.
- The probes need Chrome DevTools Protocol isolated worlds, so Chrome only. Same fixture and probes for every run.

## Recurring failures

None. Every probe passed in every scored run, so there is nothing to turn into a repo test.

## Cost and time

- Scored 9 runs: $1.82. Pilot 3 runs: $0.74. Failed starts: $0. Total $2.56 (Claude Code's reported cost per run; the executor ran on a subscription, so it is a usage estimate). Budget was 15 USD total, 6 USD per run; the largest run cost $0.33.
- Judge calls: 9 scored plus validation, run through cursor-agent; no per-call cost reported.

## Deviations from the registration

- **Usage limit.** Runs B-rep3 (`b70bc17f8792`) and C-rep3 (`37ddaa49461b`) failed at start with "You've hit your 5-hour limit" (resets 03:10 Asia/Kuala_Lumpur) after 0 turns and $0. They are invalid, not scored, and kept in `results/t1/`. They were rerun as the registered rerun, B-rep3 `23d3094837cb` and C-rep3 `230516e3179e`, from 03:12 to 03:15 the same day; those are the scores above. No cell needed more than one rerun.
- **System Chrome instead of Playwright's bundled Chromium** for the probes (the bundled browser was not installed on the Mac). Same fixture and probes for every run.
- **Harness fixes before registration** (see `prereg.md`, "Harness validation"): vacuous P3 and P5 gated on P1, and the CSS check tolerant of a missing `docs/`.
- No other deviations. All 9 scored runs were valid under the registered criteria (no reads outside the clone, no web or subagent tools, none hit the budget or time limit); denied external attempts: none.

## Phase 4 prune (after T2)

Agent text: `README.md`, `docs/README.md`, the 20 feature docs and `tests/README.md`.

- Size: **86,423 B → 66,336 B (−20,087 B, −23 %)**.

Removed:

- From the feature docs: the 做什么 / 功能, 文件 / 文件结构, 存储键 / 存储, 注入 and 测试 sections, the test-name references, and doc 11's 可修改的扩展快捷键 and doc 13's type lists.
- From `docs/README.md`: the file → manifest injection table.
- From `tests/README.md`: the harness mechanics paragraph and the list of Joget-free test files.

Moved:

- Joget facts and design trade-offs that sat inside removed sections now live in a new 「Joget 相关行为和取舍」 section in 05, 07, 08, 10, 11, 13–18 and 20. Examples: `display: none` breaks Joget's `:visible` handler, `builderSave` returns 404 for unknown ids, and `toolmenu.js` must load first.
- In docs 03, 07, 12 and 20, the shipped file names moved into the doc titles.

Kept, unchanged:

- Every 依赖 / 脆弱点 / 容易坏 / 排查 / 已知行为 / Design is invalid / 为什么不 / 原理 / 实测 section.
- Doc 11's Joget shortcut table and binding notes.
- File formats, import steps, release and installation how-tos.
- README "For agents", which was updated to describe the new doc scope.

Hygiene tests, updated to replace the pruned prose and still checked by a forced failure:

- The injection-table tests became two:
  - every file `manifest.json` ships is named in some doc;
  - backticked paths in `README.md` and `docs/README.md` exist.
- The tests/README file-list test became two:
  - every `npm test` / `npm run X` / `node tests|scripts/…` command named in `README.md` and `tests/README.md` exists;
  - `npm test` runs `tests/*.test.mjs`.

Checks: `npm test` 17/17, `npm run lint` 0 errors / 0 warnings, `npm run build:chrome` OK (Node 24.22.1).
