#!/usr/bin/env bash
# Sign the extension on AMO as an UNLISTED add-on (self-distribution, not public).
# Needs .env (copy .env.example) with your AMO API credentials from
# https://addons.mozilla.org/developers/addon/api/key/ . This script never prints them.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "Missing .env — copy .env.example to .env and fill in AMO_JWT_ISSUER / AMO_JWT_SECRET." >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
. ./.env
set +a
if [ -z "${AMO_JWT_ISSUER:-}" ] || [ -z "${AMO_JWT_SECRET:-}" ]; then
  echo "AMO_JWT_ISSUER / AMO_JWT_SECRET are empty in .env." >&2
  exit 1
fi

# Reuse an already signed version instead of submitting the same upload again.
download_status=0
node scripts/amo-download-signed.mjs || download_status=$?
if [ "$download_status" -eq 0 ]; then
  rm -f .amo-upload-uuid
  echo "Using the existing signed version from AMO. Bump the version in manifest.json to sign new changes." >&2
  exit 0
fi
if [ "$download_status" -ne 3 ]; then
  echo "Could not check AMO for an existing signed version; continuing with web-ext." >&2
fi

# web-ext 10.10.0 still creates 300-second JWTs from two separate clock reads.
# The local wrapper uses 60-second JWTs with a single timestamp.
sign_status=0
node scripts/sign-webext.mjs \
  "screenshots/**" "joget-skin-shots/**" "themes/v1.1-indigo/**" "*.zip" "node_modules/**" "dist/**" "savechime-page.js" \
                 "sign.sh" "release.sh" "scripts/**" "docs/**" "tests/**" "README.md" \
                 "CHANGELOG.md" "package.json" "package-lock.json" ".env" ".env.example" ".gitignore" \
                 "AGENTS.md" ".amo-upload-uuid" ".nvmrc" ".github/**" "store/**" "*.pem" "*.crx" || sign_status=$?

if [ "$sign_status" -ne 0 ]; then
  echo "Signing failed; checking whether AMO already has a signed XPI for this version." >&2
  if ! node scripts/amo-download-signed.mjs; then
    exit "$sign_status"
  fi
fi

rm -f .amo-upload-uuid
