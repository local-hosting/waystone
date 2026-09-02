#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
data_home="${FIELDWISE_DATA_HOME:-$root/data}"

case "${1:-}" in
  platform-geo)
    rm -rf "${data_home}/compile/platform-geo" "${data_home}/compile/platform-h3" "${data_home}/feeds/pack"
    ;;
  compile)
    rm -rf "${data_home}/feeds/compile" "${data_home}/compile"
    ;;
  *)
    echo "usage: $0 {platform-geo|compile}" >&2
    exit 1
    ;;
esac
