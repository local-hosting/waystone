#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
geokit_dir="$(cd "${root}/../geokit" && pwd)"
ref="$(sed 's/#.*//' "${root}/deps/geokit.ref" | tr -d '[:space:]')"
if [[ -z "${ref}" ]]; then
  echo "sync-geokit-pin: empty deps/geokit.ref" >&2
  exit 1
fi
if [[ ! -d "${geokit_dir}/.git" ]]; then
  echo "sync-geokit-pin: expected git repo at ${geokit_dir}" >&2
  exit 1
fi
git -C "${geokit_dir}" fetch origin tag "${ref}" 2>/dev/null || git -C "${geokit_dir}" fetch origin --tags
git -C "${geokit_dir}" checkout "${ref}"
corepack enable
(cd "${geokit_dir}" && yarn install --immutable && yarn build)
echo "sync-geokit-pin OK — geokit @ ${ref}"
