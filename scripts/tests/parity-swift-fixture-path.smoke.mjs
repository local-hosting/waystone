#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  assertGeokitSwiftParityFixturePath,
  resolveGeokitSwiftParityFixturePath,
} from '../parity-swift-fixture-path.mjs';

const path = resolveGeokitSwiftParityFixturePath();
assert.match(path, /(?:waystone|geokit)-swift\/Tests\/GeoKitCoreTests\/Fixtures\/parity-fixtures\.json$/);
assert.ok(existsSync(assertGeokitSwiftParityFixturePath()));
console.log('parity-swift-fixture-path: ok');