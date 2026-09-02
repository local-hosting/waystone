import { describe, expect, it, vi } from 'vitest';
import * as fs from 'fs';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { censusAdapter } from '../../../adapters/census/index.js';
import { nielsenAdapter } from '../../../adapters/nielsen/index.js';
import { CENSUS_CLEAN_TARGETS } from '../../../adapters/census/clean.js';
import { NIELSEN_CLEAN_TARGETS } from '../../../adapters/nielsen/clean.js';
import {
  resolveFieldwiseDataHome,
  shapesPublishPath,
} from '../../../src/pipeline/workspace/data-home.js';

const dataHome = resolveFieldwiseDataHome();

vi.mock('../../../core/publish/export-globe.js', () => ({
  runShapesCdn: vi.fn().mockResolvedValue(undefined),
}));

describe('adapter lifecycle', () => {
  it('exposes clean, stage, build, export on each adapter', () => {
    for (const adapter of [censusAdapter, nielsenAdapter]) {
      expect(typeof adapter.clean).toBe('function');
      expect(typeof adapter.stage).toBe('function');
      expect(typeof adapter.build).toBe('function');
      expect(typeof adapter.export).toBe('function');
      expect(typeof adapter.runPhase).toBe('function');
    }
  });

  it('each adapter declares its clean targets', () => {
    expect(CENSUS_CLEAN_TARGETS).toEqual(['data', 'staging', 'compile', 'deliver']);
    expect(NIELSEN_CLEAN_TARGETS).toEqual(['data', 'staging', 'deliver']);
  });

  it('nielsen clean skips data/ unless forced', () => {
    fs.mkdirSync(nielsenAdapterPaths.data, { recursive: true });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    nielsenAdapter.clean({});
    expect(fs.existsSync(nielsenAdapterPaths.data)).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('committed reference'));
    warn.mockRestore();
  });

  it('nielsen has deliver workspace for dma export', () => {
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${dataHome}/ingest/nielsen/deliver/dist`);
  });

  it('census export with publish runs full globe dist', async () => {
    const { runShapesCdn } = await import('../../../core/publish/export-globe.js');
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
