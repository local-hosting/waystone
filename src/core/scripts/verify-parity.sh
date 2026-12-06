#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WAYSTONE_ROOT="$(cd "$ROOT/../.." && pwd)"
SWIFT_ROOT="$(cd "$WAYSTONE_ROOT/../waystone-swift" && pwd)"

cd "$WAYSTONE_ROOT"
node scripts/link-self-for-dev.mjs
export NODE_PATH="${WAYSTONE_ROOT}/node_modules"
yarn build:h3
yarn build:core:bundle

cd "$ROOT"
node scripts/export-parity-fixtures.mjs --write-swift
node scripts/check-parity-fixtures.mjs

cd "$SWIFT_ROOT"
swift test --filter WaystoneCoreTests
