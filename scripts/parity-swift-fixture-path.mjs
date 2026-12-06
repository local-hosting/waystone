#!/usr/bin/env node
/**
 * Canonical path to waystone-swift parity-fixtures.json (sibling repo under local-hosting).
 */
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const waystoneRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function resolveWaystoneSwiftParityFixturePath() {
  const waystonePath = resolve(
    waystoneRoot,
    '../waystone-swift/Tests/WaystoneCoreTests/Fixtures/parity-fixtures.json',
  );
  return waystonePath;
}

export function assertWaystoneSwiftParityFixturePath() {
  const path = resolveWaystoneSwiftParityFixturePath();
  if (!existsSync(path)) {
    throw new Error(
      `Swift parity fixture missing at ${path} (checkout local-hosting/waystone-swift as a sibling)`,
    );
  }
  return path;
}