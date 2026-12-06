import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { waystoneInstallRoot } from '../../../src/lib/waystone-install-paths.js';
import { requireLocalViewMaptilerKey, resolveMaptilerKey } from '../../../core/view/write-view-assets.js';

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

  describe('requireLocalViewMaptilerKey', () => {
    it('rejects missing and blank keys before the server starts', () => {
      const viewDir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-view-'));
      try {
        expect(() => requireLocalViewMaptilerKey(viewDir, '')).toThrow('MapTiler key required');
        expect(() => requireLocalViewMaptilerKey(viewDir, '  ')).toThrow('MapTiler key required');
        expect(() => requireLocalViewMaptilerKey(viewDir, 'test-key')).not.toThrow();
      } finally {
        fs.rmSync(viewDir, { recursive: true, force: true });
      }
    });

    it('accepts a key in the generated viewer config and rejects an empty one', () => {
      const viewDir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-view-'));
      try {
        const configPath = path.join(viewDir, 'config.json');
        fs.writeFileSync(configPath, JSON.stringify({ maptilerKey: 'test-key' }));
        expect(() => requireLocalViewMaptilerKey(viewDir, '')).not.toThrow();
        fs.writeFileSync(configPath, JSON.stringify({ maptilerKey: ' ' }));
        expect(() => requireLocalViewMaptilerKey(viewDir, '')).toThrow('MapTiler key required');
      } finally {
        fs.rmSync(viewDir, { recursive: true, force: true });
      }
    });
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
