import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { waystoneInstallRoot, resolveWaystoneModuleRoot } from '../../../src/lib/waystone-install-paths.js';

const shapesRepoRoot = path.resolve(import.meta.dirname, '../../../..');

describe('waystoneInstallRoot', () => {
  it('resolves npm-installed waystone under node_modules', () => {
    const candidates = [
      path.join(shapesRepoRoot, 'node_modules/@local-hosting/waystone/package.json'),
      path.join(shapesRepoRoot, '..', 'node_modules/@local-hosting/waystone/package.json'),
      path.join(shapesRepoRoot, '..', 'package.json'),
    ];
    expect(candidates.some((candidate) => fs.existsSync(candidate))).toBe(true);
    const root = waystoneInstallRoot();
    expect(fs.existsSync(path.join(root, 'package.json'))).toBe(true);
  });

  it('resolves a waystone export via packageRoot (crosswalk)', () => {
    const crosswalkRoot = resolveWaystoneModuleRoot('crosswalk');
    expect(fs.existsSync(crosswalkRoot)).toBe(true);
  });
});