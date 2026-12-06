#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/../../.." && pwd)"
install_root="${root}/etl/tool/vercel/.prefix"
mkdir -p "${install_root}"
printf '%s\n' '{"name":"vercel-install","private":true}' > "${install_root}/package.json"
npm install --prefix "${install_root}" --no-package-lock @vercel/functions@^2.2.12 jose@^6.2.3
mkdir -p "${root}/node_modules"
cp -R "${install_root}/node_modules/." "${root}/node_modules/"
