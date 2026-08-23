#!/usr/bin/env bash
# Remove local pipeline data dirs (gitignored).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# shellcheck source=scripts/lib/section-box.sh
source "$ROOT/scripts/lib/section-box.sh"

mode="${1:-optional}"

optional_build() {
  section_box "Clean" "optional compile stacks"
  rm -rf "${FIELDWISE_DATA_HOME:-$HOME/.fieldwise}/shapes/compile/platform-geo" "${FIELDWISE_DATA_HOME:-$HOME/.fieldwise}/shapes/compile/platform-h3" "${FIELDWISE_DATA_HOME:-$HOME/.fieldwise}/feeds/pack"
  rm -f build/.DS_Store
  section_success "cleaned optional build stacks (platform-geo, platform-h3, pack)"
}

adapter_clean() {
  section_box "Clean" "adapter workspaces"
  yarn globe adapter clean all "$@"
}

full_build() {
  section_box "Clean" "compile output"
  rm -rf "${FIELDWISE_DATA_HOME:-$HOME/.fieldwise}/feeds/compile" "${FIELDWISE_DATA_HOME:-$HOME/.fieldwise}/shapes/compile"
  yarn globe adapter clean census --compile --deliver
  section_success "cleaned build/ (platform stacks) and adapters/census/{build,deliver/dist}/"
}

case "$mode" in
  optional) optional_build ;;
  adapters) adapter_clean ;;
  build) full_build ;;
  all)
    section_box "Clean" "all local data"
    adapter_clean
    section_divider
    optional_build
    section_divider
    full_build
    section_success "cleaned all adapter workspaces + compile output"
    ;;
  *)
    echo "usage: clean-data.sh [optional|adapters|build|all]" >&2
    exit 1
    ;;
esac
