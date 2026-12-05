#!/usr/bin/env node
/**
 * Canonical path to geokit-swift parity-fixtures.json (sibling repo under local-hosting).
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const geokitRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function resolveGeokitSwiftParityFixturePath() {
  const waystonePath = resolve(
    geokitRoot,
    '../waystone-swift/Tests/GeoKitCoreTests/Fixtures/parity-fixtures.json',
  );
  if (existsSync(waystonePath)) return waystonePath;

  return resolve(
    geokitRoot,
    '../geokit-swift/Tests/GeoKitCoreTests/Fixtures/parity-fixtures.json',
  );
}

export function assertGeokitSwiftParityFixturePath() {
  const path = resolveGeokitSwiftParityFixturePath();
  if (!existsSync(path)) {
    throw new Error(
      `Swift parity fixture missing at ${path} (checkout local-hosting/waystone-swift or local-hosting/geokit-swift as a sibling)`,
    );
  }
  return path;
}