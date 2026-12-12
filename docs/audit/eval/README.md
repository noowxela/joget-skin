# Agent-text ablation harness (phase 3)

See `prereg.md` (T1) and `prereg-t2.md` (T2) for the design and `results.md` for the outcome. Raw per-run data is in `results/t1/` and `results/t2/`. T2 uses `t2.prompt.txt`, `probe_t2.mjs`, `fixture/t2-*.html` and `gold/apply_gold_t2.py`; the task is read from each run's meta, or passed as `--task t2` with `--dir`.

Work happens outside the repo in `~/joget-eval/` (conds, runs, grade, judge, private). Needs Node 24, Python 3, Claude Code, cursor-agent, Google Chrome and a Playwright install (`PLAYWRIGHT=/path/to/playwright/index.mjs`).

```bash
python3 docs/audit/eval/build_conds.py ee1a80b         # ~/joget-eval/conds/{A,B,C}
python3 docs/audit/eval/run_one.py t1 A rep1           # one isolated run → prints run id
python3 docs/audit/eval/audit.py <id>                  # which text files the run opened; leak check
PLAYWRIGHT=… python3 docs/audit/eval/grade.py <id>     # objective score of 9
python3 docs/audit/eval/judge.py <id>...               # blinded judge
python3 docs/audit/eval/report.py t1 [--json]          # medians + prune rule
```
