#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  assertWaystoneSwiftParityFixturePath,
  resolveWaystoneSwiftParityFixturePath,
} from '../parity-swift-fixture-path.mjs';

const path = resolveWaystoneSwiftParityFixturePath();
if (existsSync(new URL('../../../waystone-swift/Tests/WaystoneCoreTests/Fixtures/parity-fixtures.json', import.meta.url))) {
  assert.match(path, /waystone-swift\/Tests\/WaystoneCoreTests\/Fixtures\/parity-fixtures\.json$/);
}
assert.match(path, /waystone-swift\/Tests\/WaystoneCoreTests\/Fixtures\/parity-fixtures\.json$/);
assert.ok(existsSync(assertWaystoneSwiftParityFixturePath()));
console.log('parity-swift-fixture-path: ok');