#!/usr/bin/env bash
# Vercel Ignored Build Step — exit 0 skips deployment, exit 1 proceeds.
# https://vercel.com/docs/project-configuration/project-settings#ignored-build-step
#
# main is the staging branch (deploymentEnabled.main). CI ships prebuilt dist via deploy-shapes.yml.
# Git webhooks still lack dist/ (gitignored), so this script skips those builds.
# globe-static ships a pre-built dist/ tree (yarn dist → ~/.fieldwise/shapes/publish).
# Git pushes do not include dist/ (gitignored). Skip those deploys instead of failing.
# CLI deploy: run `yarn sync:dist` then `yarn deploy`, or use `yarn publish`.

set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
dist_index="${root}/dist/index.json"

if [[ -f "$dist_index" ]]; then
  echo "dist/index.json present — proceeding with Vercel deployment"
  exit 1
fi

echo "Skipping Vercel deployment: dist/index.json missing (gitignored publish tree)."
echo "Build locally: yarn dist  →  yarn sync:dist  →  yarn deploy"
echo "Or one step: yarn publish"
exit 0
