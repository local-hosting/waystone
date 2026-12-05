import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  installMiddlewareDependencies,
  patchMiddlewarePackageJson,
} from '../../../core/deploy/vercel-patch-prebuilt-output.js';

describe('vercel-patch-prebuilt-output', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('writes a minimal middleware package.json without portal deps', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-shapes-mw-'));
    tempDirs.push(dir);

    expect(patchMiddlewarePackageJson(dir)).toBe(true);

    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    expect(pkg.dependencies).toEqual({
      '@vercel/functions': '^2.2.12',
      jose: '^6.2.3',
    });
    expect(pkg.dependencies['@local-hosting/waystone/core']).toBeUndefined();
  });

  it('installs edge deps into middleware.func without portal errors', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-shapes-mw-'));
    tempDirs.push(dir);

    patchMiddlewarePackageJson(dir);
    installMiddlewareDependencies(dir);

    expect(fs.existsSync(path.join(dir, 'node_modules/@vercel/functions'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'node_modules/jose'))).toBe(true);
  });
});
