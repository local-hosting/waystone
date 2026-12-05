import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { geokitInstallRoot, resolveGeokitModuleRoot } from '../../../src/lib/geokit-install-paths.js';

const shapesRepoRoot = path.resolve(import.meta.dirname, '../../../..');

describe('geokitInstallRoot', () => {
  it('resolves npm-installed geokit under node_modules', () => {
    const nm = path.join(shapesRepoRoot, 'node_modules/@local-hosting/geokit/package.json');
    expect(fs.existsSync(nm)).toBe(true);

    const root = geokitInstallRoot();
    expect(root).toBe(path.dirname(nm));
  });

  it('resolves a geokit export via packageRoot (crosswalk)', () => {
    const crosswalkRoot = resolveGeokitModuleRoot('crosswalk');
    expect(fs.existsSync(path.join(crosswalkRoot, 'us.ts'))).toBe(true);
  });
});