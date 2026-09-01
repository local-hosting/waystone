#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
versions_file="${root}/deps/geokit.versions.json"
if [[ ! -f "${versions_file}" ]]; then
  echo "sync-geokit-version: missing ${versions_file}" >&2
  exit 1
fi
node --input-type=module - "${root}" <<'NODE'
import fs from 'node:fs';
const root = process.argv[1];
const versions = JSON.parse(fs.readFileSync(`${root}/deps/geokit.versions.json`, 'utf8'));
const pkgPath = `${root}/package.json`;
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
for (const [name, version] of Object.entries(versions)) {
  if (pkg.dependencies?.[name]) pkg.dependencies[name] = version;
}
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
NODE
(cd "${root}" && yarn install)
echo "sync-geokit-version OK"
