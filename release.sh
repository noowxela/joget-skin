#!/usr/bin/env bash
# Cut a signed, self-hosted Firefox release of Joget Skin and publish
# updates.json plus the changelog page to GitHub Pages. See docs/15-auto-update.md.
#
# Usage:
#   ./release.sh                 # current version if not yet tagged, otherwise bump patch
#   ./release.sh 1.4.2           # set this version (commits if the tree version differs)
#   ./release.sh --dry-run
#   ./release.sh --dry-run 1.4.2
#
# CHANGELOG.md must already have a "## <version> — YYYY-MM-DD" entry for the
# version being released, or the script exits before bumping or signing.
#
# --dry-run does the local steps (version bump, commit, tag, generate
# updates.json and the Pages HTML from a placeholder xpi) and skips anything
# that talks to the network: AMO (sign.sh), gh release, git push, and the
# Pages publish push. A real run fetches origin/gh-pages and bases the new
# Pages commit on that tip, so a stale local gh-pages branch cannot block
# the push.
set -euo pipefail

OWNER="noowxela"
NAME="joget-skin"
ADDON_ID="joget-skin@alexwoon"
REMOTE="origin"
PAGES_BRANCH="gh-pages"
UPDATE_PATH="updates.json"

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

DRY_RUN=0
TARGET=""
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --help|-h)
      sed -n '2,16p' "$0"
      exit 0
      ;;
    -*)
      echo "unknown option: $arg" >&2
      exit 1
      ;;
    *)
      if [ -n "$TARGET" ]; then
        echo "unexpected extra argument: $arg" >&2
        exit 1
      fi
      TARGET="$arg"
      ;;
  esac
done

if [ -n "$TARGET" ] && [[ "$TARGET" == v* ]]; then
  echo "pass the version without a leading v (got $TARGET)" >&2
  exit 1
fi
if [ -n "$TARGET" ] && [[ ! "$TARGET" =~ ^[0-9]+(\.[0-9]+)*$ ]]; then
  echo "version must look like 1.4.1, not $TARGET" >&2
  exit 1
fi

log() { printf '%s\n' "$*"; }
warn() { printf 'warning: %s\n' "$*" >&2; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

if [ "$DRY_RUN" -eq 1 ]; then
  warn "dry-run: will not call AMO, gh, or git push; local commit/tag may still happen"
fi

# --- clean tree (ignore personal files we never commit) ---
dirty=""
while IFS= read -r line || [ -n "$line" ]; do
  [ -z "$line" ] && continue
  path="${line#???}"
  case "$line" in
    R*|" R"*|C*|" C"*) path="${path#* -> }" ;;
  esac
  case "$path" in
    .amo-upload-uuid|AGENTS.md) continue ;;
  esac
  dirty="${dirty}${line}
"
done < <(git status --porcelain)

if [ -n "$dirty" ]; then
  printf '%s' "$dirty"
  die "working tree is not clean (aside from .amo-upload-uuid / AGENTS.md)"
fi

current="$(node --input-type=module -e 'import fs from "fs"; console.log(JSON.parse(fs.readFileSync("manifest.json","utf8")).version)')"
pkgver="$(node --input-type=module -e 'import fs from "fs"; console.log(JSON.parse(fs.readFileSync("package.json","utf8")).version)')"
[ "$current" = "$pkgver" ] || die "manifest.json version ($current) != package.json version ($pkgver)"

tag_exists() { git rev-parse -q --verify "refs/tags/v$1" >/dev/null; }

bump_patch() {
  local v="$1"
  if [[ ! "$v" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+)$ ]]; then
    die "cannot bump patch of non-X.Y.Z version: $v"
  fi
  echo "${BASH_REMATCH[1]}.${BASH_REMATCH[2]}.$((BASH_REMATCH[3] + 1))"
}

if [ -z "$TARGET" ]; then
  if tag_exists "$current"; then
    TARGET="$(bump_patch "$current")"
    log "v$current already tagged; bumping patch to $TARGET"
  else
    TARGET="$current"
    log "v$current is not tagged yet; releasing this version"
  fi
fi

set_versions() {
  local ver="$1"
  TARGET_VERSION="$ver" node --input-type=module -e '
    import fs from "fs";
    const v = process.env.TARGET_VERSION;
    for (const f of ["manifest.json", "package.json"]) {
      const j = JSON.parse(fs.readFileSync(f, "utf8"));
      j.version = v;
      fs.writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
    }
  '
}

# Fail early if the changelog has no heading for this version (before any commit/tag).
[ -f CHANGELOG.md ] || die "CHANGELOG.md is missing; add a ## $TARGET entry before releasing."
node scripts/gen-pages.mjs --changelog CHANGELOG.md --require-version "$TARGET" --check-only

if [ "$current" != "$TARGET" ]; then
  set_versions "$TARGET"
  git add -- manifest.json package.json
  git commit -m "v${TARGET}: bump version for release"
  log "committed version bump $current → $TARGET"
else
  log "manifest already at $TARGET; no version-bump commit"
fi

if tag_exists "$TARGET"; then
  tagged="$(git rev-parse "v${TARGET}^{commit}")"
  head="$(git rev-parse HEAD)"
  if [ "$tagged" != "$head" ]; then
    die "tag v$TARGET already exists on $tagged, not HEAD $head"
  fi
  log "tag v$TARGET already points at HEAD"
else
  git tag -a "v$TARGET" -m "v$TARGET"
  log "created tag v$TARGET"
fi

XPI_NAME="joget-skin-${TARGET}.xpi"
XPI_LINK="https://github.com/${OWNER}/${NAME}/releases/download/v${TARGET}/${XPI_NAME}"
# Chrome (unpacked) asset with the Mac updater, fixed name for releases/latest/download (docs/19-chrome.md)
node scripts/build-chrome-release.mjs
CHROME_ZIP="web-ext-artifacts/joget-skin-chrome.zip"
[ -f "$CHROME_ZIP" ] || die "build-chrome-release.mjs did not produce $CHROME_ZIP"
# Unpacked / Mac-updater installs must keep the in-extension update row.
if unzip -p "$CHROME_ZIP" manifest.json | grep -q '"update_url"'; then
  die "$CHROME_ZIP must not contain update_url (that belongs only in the policy .crx)"
fi

SIGNED_XPI=""

if [ "$DRY_RUN" -eq 1 ]; then
  mkdir -p web-ext-artifacts
  SIGNED_XPI="web-ext-artifacts/${XPI_NAME}"
  printf 'dry-run placeholder xpi for %s\n' "$TARGET" > "$SIGNED_XPI"
  warn "dry-run: skipped sign.sh (AMO); placeholder $SIGNED_XPI will not be published"
else
  [ -f .env ] || die "missing .env (needed by sign.sh for AMO credentials). Copy .env.example to .env and fill it in; this script never reads that file itself."
  bash ./sign.sh
  found=""
  for f in web-ext-artifacts/*-"$TARGET".xpi; do
    [ -e "$f" ] || continue
    found="$f"
    break
  done
  # prefer the newest match if several
  for f in web-ext-artifacts/*-"$TARGET".xpi; do
    [ -e "$f" ] || continue
    if [ -z "$found" ] || [ "$f" -nt "$found" ]; then
      found="$f"
    fi
  done
  [ -n "$found" ] || die "sign.sh finished but no web-ext-artifacts/*-${TARGET}.xpi was produced"
  cp "$found" "web-ext-artifacts/${XPI_NAME}"
  SIGNED_XPI="web-ext-artifacts/${XPI_NAME}"
  log "signed xpi: $found → $SIGNED_XPI"
fi

# Self-hosted Chrome build for policy installs (docs/19-chrome.md). Only when the signing key exists;
# the key lives outside the repo and is never published.
CRX_KEY="${CHROME_CRX_KEY:-$HOME/.config/joget-skin/chrome-crx-key.pem}"
CRX_FILE=""
if [ -f "$CRX_KEY" ]; then
  node scripts/build-crx.mjs --key "$CRX_KEY"
  CRX_FILE="web-ext-artifacts/joget-skin-chrome-${TARGET}.crx"
  [ -f "$CRX_FILE" ] || die "build-crx.mjs did not produce $CRX_FILE"
  [ -f web-ext-artifacts/chrome-updates.xml ] || die "build-crx.mjs did not produce web-ext-artifacts/chrome-updates.xml"
  log "self-hosted Chrome build: $CRX_FILE"
  # build-crx.mjs rebuilds dist/chrome; the unpacked tree and zip must stay without update_url.
  if grep -q '"update_url"' dist/chrome/manifest.json; then
    die "dist/chrome/manifest.json must not contain update_url after building the .crx"
  fi
  if unzip -p "$CHROME_ZIP" manifest.json | grep -q '"update_url"'; then
    die "$CHROME_ZIP must not contain update_url after building the .crx"
  fi
else
  warn "no Chrome signing key at $CRX_KEY; skipping the self-hosted .crx (see docs/19-chrome.md)"
fi

WORKDIR="$(mktemp -d "${TMPDIR:-/tmp}/joget-skin-release.XXXXXX")"
cleanup() { rm -rf "$WORKDIR"; }
trap cleanup EXIT

EXISTING="$WORKDIR/updates.in.json"
if [ "$DRY_RUN" -eq 0 ]; then
  if git ls-remote --exit-code "$REMOTE" "refs/heads/${PAGES_BRANCH}" >/dev/null 2>&1; then
    git fetch "$REMOTE" "$PAGES_BRANCH"
    git show "FETCH_HEAD:${UPDATE_PATH}" > "$EXISTING" 2>/dev/null || true
  elif git show-ref --verify --quiet "refs/heads/${PAGES_BRANCH}"; then
    git show "${PAGES_BRANCH}:${UPDATE_PATH}" > "$EXISTING" 2>/dev/null || true
  fi
elif [ -n "${UPDATES_JSON:-}" ] && [ -f "${UPDATES_JSON}" ]; then
  cp "$UPDATES_JSON" "$EXISTING"
fi

min_version="$(node --input-type=module -e 'import fs from "fs"; console.log(JSON.parse(fs.readFileSync("manifest.json","utf8")).browser_specific_settings.gecko.strict_min_version)')"
gen_cmd=(
  node scripts/gen-updates-json.mjs
  --id "$ADDON_ID"
  --version "$TARGET"
  --xpi "$SIGNED_XPI"
  --update-link "$XPI_LINK"
  --min-version "$min_version"
  --output "$WORKDIR/updates.json"
)
if [ -s "$EXISTING" ]; then
  gen_cmd+=(--input "$EXISTING")
fi
"${gen_cmd[@]}"
log "generated updates.json:"
cat "$WORKDIR/updates.json"

mkdir -p "$WORKDIR/site"
node scripts/gen-pages.mjs   --changelog CHANGELOG.md   --output-dir "$WORKDIR/site"   --latest-version "$TARGET"   --require-version "$TARGET"   --xpi-url "$XPI_LINK"
log "generated Pages HTML for v$TARGET"

if [ "$DRY_RUN" -eq 1 ]; then
  mkdir -p web-ext-artifacts
  cp "$WORKDIR/updates.json" web-ext-artifacts/updates.dry-run.json
  cp "$WORKDIR/site/index.html" web-ext-artifacts/index.dry-run.html
  cp "$WORKDIR/site/changelog.html" web-ext-artifacts/changelog.dry-run.html
  log "dry-run: wrote web-ext-artifacts/updates.dry-run.json, index.dry-run.html, changelog.dry-run.html"
  log "dry-run: would create GitHub release v$TARGET with $XPI_NAME and $(basename "$CHROME_ZIP")${CRX_FILE:+ and $(basename "$CRX_FILE")}"
  log "dry-run: would publish updates.json and the changelog page to $REMOTE $PAGES_BRANCH"
  log "dry-run: would git push $REMOTE HEAD and tag v$TARGET"
  log "dry-run complete for v$TARGET"
  exit 0
fi

# Release notes: this version's CHANGELOG.md body plus the install note.
NOTES_FILE="$WORKDIR/release-notes.md"
node scripts/release-notes.mjs "$TARGET" --changelog CHANGELOG.md --output "$NOTES_FILE"

git remote get-url "$REMOTE" >/dev/null 2>&1 || die "no git remote named $REMOTE. Create the GitHub repo and add it first (see docs/15-auto-update.md)."

git push "$REMOTE" HEAD
git push "$REMOTE" "v$TARGET"

ASSETS=("$SIGNED_XPI" "$CHROME_ZIP")
if [ -n "$CRX_FILE" ]; then
  ASSETS+=("$CRX_FILE")
fi
if gh release view "v$TARGET" --repo "${OWNER}/${NAME}" >/dev/null 2>&1; then
  warn "release v$TARGET already exists; uploading ${ASSETS[*]}"
  gh release upload "v$TARGET" "${ASSETS[@]}" --repo "${OWNER}/${NAME}" --clobber
else
  gh release create "v$TARGET" "${ASSETS[@]}" \
    --repo "${OWNER}/${NAME}" \
    --title "Skin for Joget DX v$TARGET" \
    --notes-file "$NOTES_FILE"
fi

PAGES_DIR="$WORKDIR/pages"
if git ls-remote --exit-code "$REMOTE" "refs/heads/${PAGES_BRANCH}" >/dev/null 2>&1; then
  git fetch "$REMOTE" "$PAGES_BRANCH"
  # Always start from origin's tip. `git worktree add gh-pages` would use the
  # local branch, which can lag origin and make the later push a non-fast-forward
  # (this happened on the v1.4.2 release: local b290c79 vs origin 510c566).
  git worktree add --detach "$PAGES_DIR" FETCH_HEAD
  # Refresh the local branch pointer when nothing else has it checked out.
  git branch -f "$PAGES_BRANCH" FETCH_HEAD 2>/dev/null || true
else
  git worktree add --detach "$PAGES_DIR" HEAD
  git -C "$PAGES_DIR" checkout --orphan "$PAGES_BRANCH"
  git -C "$PAGES_DIR" rm -rf --ignore-unmatch . >/dev/null 2>&1 || true
  # checkout --orphan keeps the files in the tree; clear them so we only publish the feed
  find "$PAGES_DIR" -mindepth 1 -maxdepth 1 ! -name ".git" -exec rm -rf {} +
fi

cp "$WORKDIR/updates.json" "$PAGES_DIR/$UPDATE_PATH"
cp "$WORKDIR/site/index.html" "$PAGES_DIR/index.html"
cp "$WORKDIR/site/changelog.html" "$PAGES_DIR/changelog.html"

git -C "$PAGES_DIR" add -- "$UPDATE_PATH" index.html changelog.html
# Only after the .crx is on the release: Chrome downloads it as soon as it sees the new version.
if [ -n "$CRX_FILE" ]; then
  cp web-ext-artifacts/chrome-updates.xml "$PAGES_DIR/chrome-updates.xml"
  git -C "$PAGES_DIR" add -- chrome-updates.xml
fi
if git -C "$PAGES_DIR" diff --cached --quiet; then
  log "gh-pages already up to date"
else
  git -C "$PAGES_DIR" commit -m "pages for v$TARGET"
  git -C "$PAGES_DIR" push "$REMOTE" "HEAD:refs/heads/${PAGES_BRANCH}"
fi

git worktree remove "$PAGES_DIR" --force

# Best-effort: turn Pages on the first time. Failure is not fatal; the branch is already pushed.
if ! gh api "repos/${OWNER}/${NAME}/pages" >/dev/null 2>&1; then
  if gh api -X POST "repos/${OWNER}/${NAME}/pages" \
      -f build_type=legacy \
      -F "source[branch]=${PAGES_BRANCH}" \
      -F "source[path]=/" >/dev/null 2>&1; then
    log "enabled GitHub Pages from ${PAGES_BRANCH} /"
  else
    warn "could not enable GitHub Pages automatically. In the GitHub repo: Settings → Pages → Deploy from branch → ${PAGES_BRANCH} / (root)."
  fi
fi

log "published https://${OWNER}.github.io/${NAME}/"
log "updates https://${OWNER}.github.io/${NAME}/updates.json"
log "release https://github.com/${OWNER}/${NAME}/releases/tag/v${TARGET}"
log "done v$TARGET"
