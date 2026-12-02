#!/usr/bin/env bash
# Publish current package.json to GitHub Packages (idempotent on 409).
set -euo pipefail

set +e
log="$(mktemp)"
npm publish --ignore-scripts --registry https://npm.pkg.github.com 2>&1 | tee "$log"
code="${PIPESTATUS[0]}"
set -e

if [ "$code" -eq 0 ]; then
  exit 0
fi
if grep -qE '409|Cannot publish over existing version|already exists' "$log"; then
  echo "Version already on registry; treating as success."
  exit 0
fi
exit "$code"