#!/usr/bin/env python3
"""Build the three single-commit eval repos (A, B, C) under ~/joget-eval/conds.

usage: build_conds.py <base commit>   (run from the joget-skin repo)

All three share the code of <base commit>. Text under test (README.md, docs/, tests/README.md) and
tests/repo-hygiene.test.mjs (which lints that text) are removed, then each condition adds back:
  A  all agent text at <base commit>: README.md + docs/ (index + 20 feature docs) + tests/README.md
  B  README.md + the Joget-knowledge sections of each doc (extract_joget below)
  C  README.md only (its "For agents" section is the root instruction)
docs/audit/ (this harness) is never part of any condition.
"""
import os, re, shutil, subprocess, sys, pathlib

HOME = pathlib.Path.home()
OUT = HOME / "joget-eval" / "conds"
REPO = pathlib.Path(__file__).resolve().parents[3]
BASE = sys.argv[1]
TEXT_PATHS = ["README.md", "docs", "tests/README.md", "tests/repo-hygiene.test.mjs"]
# Section headings that carry Joget domain knowledge (what Joget does, how it breaks, how to debug it).
KEEP = re.compile(r"依赖|脆弱|容易坏|排查|兼容|已知行为|Design is invalid|为什么不|原理")
INDEX_KEEP = re.compile(r"兼容|功能文档|排查")

def show(path):
    return subprocess.run(["git", "show", f"{BASE}:{path}"], cwd=REPO, check=True, capture_output=True).stdout

def extract_joget(md: str, keep=KEEP) -> str:
    """Title + every block whose header ('## x' or a line starting '**x**') matches keep."""
    lines = md.split("\n")
    out, cur, keeping, in_code = [lines[0]], [], False, False
    def flush():
        if keeping and cur:
            out.append(""); out.extend(cur)
    for line in lines[1:]:
        if line.startswith("```"):
            in_code = not in_code
        header = not in_code and (line.startswith("## ") or re.match(r"^\*\*[^*]+\*\*", line))
        if header:
            flush()
            cur, keeping = [line], bool(keep.search(re.match(r"^(## .*|\*\*[^*]+\*\*)", line).group(1)))
        else:
            cur.append(line)
    flush()
    text = "\n".join(out)
    return re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"

def build(name, files):
    d = OUT / name
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    tar = subprocess.run(["git", "archive", BASE], cwd=REPO, check=True, capture_output=True).stdout
    subprocess.run(["tar", "-x", "-C", str(d)], input=tar, check=True)
    for p in TEXT_PATHS:
        t = d / p
        if t.is_dir():
            shutil.rmtree(t)
        elif t.exists():
            t.unlink()
    for rel, data in files.items():
        t = d / rel
        t.parent.mkdir(parents=True, exist_ok=True)
        t.write_bytes(data)
    env = dict(os.environ, GIT_AUTHOR_NAME="eval", GIT_AUTHOR_EMAIL="eval@example.invalid",
               GIT_COMMITTER_NAME="eval", GIT_COMMITTER_EMAIL="eval@example.invalid",
               GIT_AUTHOR_DATE="2026-01-01T00:00:00Z", GIT_COMMITTER_DATE="2026-01-01T00:00:00Z")
    subprocess.run(["git", "init", "-q", "-b", "main"], cwd=d, check=True)
    subprocess.run(["git", "add", "-A"], cwd=d, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "init"], cwd=d, check=True, env=env)
    # dependencies: APFS clone of the audit repo's installed node_modules (same lockfile)
    subprocess.run(["cp", "-c", "-R", str(REPO / "node_modules"), str(d / "node_modules")], check=True)
    return d

docs = [p for p in subprocess.run(["git", "ls-tree", "-r", "--name-only", BASE, "docs"], cwd=REPO, check=True,
        capture_output=True, text=True).stdout.split() if p.endswith(".md") and not p.startswith("docs/audit/")]
readme = show("README.md")
A = {"README.md": readme, "tests/README.md": show("tests/README.md"), **{p: show(p) for p in docs}}
B = {"README.md": readme}
for p in docs:
    md = show(p).decode("utf-8")
    B[p] = extract_joget(md, INDEX_KEEP if p == "docs/README.md" else KEEP).encode("utf-8")
C = {"README.md": readme}

sizes = {}
for name, files in (("A", A), ("B", B), ("C", C)):
    build(name, files)
    sizes[name] = sum(len(v) for v in files.values())
    print(name, sizes[name], "text bytes,", len(files), "files")

def code_hash(d):
    files = subprocess.run(["git", "ls-files"], cwd=d, capture_output=True, text=True, check=True).stdout.split()
    files = [f for f in files if f not in ("README.md", "tests/README.md") and not f.startswith("docs/")]
    return subprocess.run("git ls-files -s -- " + " ".join(files) + " | shasum", shell=True, cwd=d,
                          capture_output=True, text=True).stdout.strip()
h = {n: code_hash(OUT / n) for n in "ABC"}
assert len(set(h.values())) == 1, h
print("code identical across A/B/C:", h["A"][:12])
