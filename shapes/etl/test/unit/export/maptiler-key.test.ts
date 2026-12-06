import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { waystoneInstallRoot } from '../../../src/lib/waystone-install-paths.js';
import { resolveMaptilerKey } from '../../../core/view/write-view-assets.js';

describe('resolveMaptilerKey', () => {
  it('prefers MAPTILER_KEY from the process environment', () => {
    const previous = process.env.MAPTILER_KEY;
    process.env.MAPTILER_KEY = 'from-process-env';
    try {
      expect(resolveMaptilerKey()).toBe('from-process-env');
    } finally {
      if (previous === undefined) delete process.env.MAPTILER_KEY;
      else process.env.MAPTILER_KEY = previous;
    }
  });

  it('falls back to waystone install .env when env is unset', () => {
    const waystoneEnv = path.join(waystoneInstallRoot(), '.env');
    if (!fs.existsSync(waystoneEnv)) return;

    const previous = process.env.MAPTILER_KEY;
    const previousVite = process.env.VITE_MAPTILER_KEY;
    delete process.env.MAPTILER_KEY;
    delete process.env.VITE_MAPTILER_KEY;

    try {
      expect(resolveMaptilerKey().length).toBeGreaterThan(0);
    } finally {
      if (previous === undefined) delete process.env.MAPTILER_KEY;
      else process.env.MAPTILER_KEY = previous;
      if (previousVite === undefined) delete process.env.VITE_MAPTILER_KEY;
      else process.env.VITE_MAPTILER_KEY = previousVite;
    }
  });
});
