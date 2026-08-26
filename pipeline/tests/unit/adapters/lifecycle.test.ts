import { describe, expect, it, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { fccAdapterPaths } from '../../../adapters/fcc/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { censusAdapter } from '../../../adapters/census/index.js';
import { fccAdapter } from '../../../adapters/fcc/index.js';
import { nielsenAdapter } from '../../../adapters/nielsen/index.js';
import { cleanFcc, FCC_CLEAN_TARGETS } from '../../../adapters/fcc/clean.js';
import { CENSUS_CLEAN_TARGETS } from '../../../adapters/census/clean.js';
import { NIELSEN_CLEAN_TARGETS } from '../../../adapters/nielsen/clean.js';
import { resolveFieldwiseDataHome, shapesPublishPath } from '../../../src/pipeline/workspace/data-home.js';

const home = resolveFieldwiseDataHome();

vi.mock('../../../src/export/export-globe.js', () => ({
  runShapesCdn: vi.fn().mockResolvedValue(undefined),
}));

describe('adapter lifecycle', () => {
  it('exposes clean, stage, build, export on each adapter', () => {
    for (const adapter of [censusAdapter, fccAdapter, nielsenAdapter]) {
      expect(typeof adapter.clean).toBe('function');
      expect(typeof adapter.stage).toBe('function');
      expect(typeof adapter.build).toBe('function');
      expect(typeof adapter.export).toBe('function');
      expect(typeof adapter.runPhase).toBe('function');
    }
  });

  it('each adapter declares its clean targets', () => {
    expect(CENSUS_CLEAN_TARGETS).toEqual(['data', 'staging', 'compile', 'deliver']);
    expect(FCC_CLEAN_TARGETS).toEqual(['data', 'staging']);
    expect(NIELSEN_CLEAN_TARGETS).toEqual(['data', 'staging', 'deliver']);
  });

  it('fcc clean removes only requested workspace dirs', () => {
    const tmp = path.join(fccAdapterPaths.staging, '.lifecycle-test');
    fs.mkdirSync(tmp, { recursive: true });
    expect(fs.existsSync(tmp)).toBe(true);

    fs.mkdirSync(fccAdapterPaths.data, { recursive: true });
    cleanFcc({ clean: ['staging'] });
    expect(fs.existsSync(fccAdapterPaths.staging)).toBe(false);
    expect(fs.existsSync(fccAdapterPaths.data)).toBe(true);
  });

  it('nielsen clean skips data/ unless forced', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    nielsenAdapter.clean({});
    expect(fs.existsSync(nielsenAdapterPaths.data)).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('committed reference'));
    warn.mockRestore();
  });

  it('nielsen has deliver workspace for dma export', () => {
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${home}/ingest/nielsen/deliver/dist`);
  });

  it('census export with publish runs full globe dist', async () => {
    const { runShapesCdn } = await import('../../../src/export/export-globe.js');
    const { exportCensus } = await import('../../../adapters/census/export.js');

    await exportCensus({ publish: true, preview: true });

    expect(runShapesCdn).toHaveBeenCalledWith({
      dryRun: undefined,
      publish: true,
      preview: true,
    });
  });

  it('census deliver path is on adapter paths', () => {
    expect(censusAdapterPaths.deliverBuild).toBe(shapesPublishPath());
  });
});
