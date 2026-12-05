import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { waystoneInstallRoot, resolveWaystoneModuleRoot } from '../../../src/lib/waystone-install-paths.js';

const shapesRepoRoot = path.resolve(import.meta.dirname, '../../../..');

describe('waystoneInstallRoot', () => {
  it('resolves npm-installed waystone under node_modules', () => {
    const nm = path.join(shapesRepoRoot, 'node_modules/@local-hosting/waystone/package.json');
    expect(fs.existsSync(nm)).toBe(true);

    const root = waystoneInstallRoot();
    expect(root).toBe(path.dirname(nm));
  });

  it('resolves a waystone export via packageRoot (crosswalk)', () => {
    const crosswalkRoot = resolveWaystoneModuleRoot('crosswalk');
    expect(fs.existsSync(path.join(crosswalkRoot, 'us.ts'))).toBe(true);
  });
});