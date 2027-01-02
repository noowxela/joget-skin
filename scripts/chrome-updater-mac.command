#!/bin/bash
# Skin for Joget DX — update the Chrome (unpacked) copy in the folder this file sits in.
# Double-click in Finder. Downloads the latest Chrome build from GitHub Releases, checks it,
# and swaps it in for this folder (needs only curl and unzip, both built into macOS). Then reload the extension in chrome://extensions (↻).
# Shipped inside the release asset joget-skin-chrome.zip (scripts/build-chrome-release.mjs).
# See docs/19-chrome.md「Mac：双击更新」.
set -euo pipefail

URL="${SKIN_UPDATE_URL:-https://github.com/noowxela/joget-skin/releases/latest/download/joget-skin-chrome.zip}"
DIR="$(cd "$(dirname "$0")" && pwd)"
NAME_RE='"name": *"(Skin for Joget DX|Joget Skin)'

version_of() {
  sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$1" | head -n 1
}

echo "Skin for Joget DX — Chrome 版更新"
echo "文件夹：$DIR"
echo

# Guard: only ever replace files in a folder that really holds this extension.
if [ ! -f "$DIR/manifest.json" ] || ! grep -Eq "$NAME_RE" "$DIR/manifest.json"; then
  echo "✗ 这个文件要放在扩展文件夹里（和 manifest.json 同一层）才能用，什么都没改。"
  exit 1
fi
OLD="$(version_of "$DIR/manifest.json")"

PARENT="$(dirname "$DIR")"
BASE="$(basename "$DIR")"
cd "$PARENT"   # never run from inside the folder that gets swapped
TMP="$(mktemp -d)"
STAGE="$PARENT/.$BASE.update-$$"   # next to the folder, so the final swap is a rename on the same disk
OLDCOPY="$PARENT/.$BASE.old-$$"
cleanup() { rm -rf "$TMP" "$STAGE" "$OLDCOPY"; }
trap cleanup EXIT

echo "当前版本：$OLD，正在下载最新版…"
if ! curl -fsSL --retry 2 "$URL" -o "$TMP/new.zip"; then
  echo "✗ 下载失败，请检查网络后再试。什么都没改。"
  exit 1
fi
mkdir "$STAGE"
if ! unzip -q "$TMP/new.zip" -d "$STAGE" || [ ! -f "$STAGE/manifest.json" ] || ! grep -Eq "$NAME_RE" "$STAGE/manifest.json"; then
  echo "✗ 下载的文件不对，没有更新。"
  exit 1
fi
NEW="$(version_of "$STAGE/manifest.json")"

if [ "$NEW" = "$OLD" ]; then
  echo "✓ 已经是最新版 $NEW，不用更新。"
  exit 0
fi

# Swap folders: the old copy is only removed after the new one is in place. If the second rename
# fails, put the old one back. (This script keeps running from the moved copy; bash has it open.)
mv "$DIR" "$OLDCOPY"
if ! mv "$STAGE" "$DIR"; then
  mv "$OLDCOPY" "$DIR"
  echo "✗ 替换文件夹失败，已恢复原来的版本 $OLD。"
  exit 1
fi
echo "✓ 已从 $OLD 更新到 $NEW。"
echo
echo "最后一步：在 Chrome 打开 chrome://extensions，在 Skin for Joget DX 上点 ↻（重新加载）。"
