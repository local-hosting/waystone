import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { NielsenIngestAdapter, rebuildNielsenDmaFromCounties } from '../../../adapters/nielsen/index.js';

describe('Nielsen DMA build', () => {
  it('rebuildNielsenDmaFromCounties fails fast without counties', () => {
    expect(() =>
      rebuildNielsenDmaFromCounties({ countiesPath: path.join(os.tmpdir(), 'missing-counties-all.json') })
    ).toThrow(/missing counties/);
  });

  it('build verifies existing DMA JSON without --fetch', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fieldwise-nielsen-'));
    const dataHome = path.join(tmp, 'data');
    const nielsenDir = path.join(dataHome, 'ingest', 'nielsen');
    const priorHome = process.env.FIELDWISE_DATA_HOME;
    const priorNielsen = process.env.NIELSEN_DATA_DIR;
    process.env.FIELDWISE_DATA_HOME = dataHome;
    process.env.NIELSEN_DATA_DIR = nielsenDir;
    try {
      fs.mkdirSync(nielsenDir, { recursive: true });
      fs.writeFileSync(path.join(nielsenDir, 'austin.json'), JSON.stringify({ type: 'FeatureCollection', features: [] }));
      const adapter = new NielsenIngestAdapter();
      await expect(adapter.build({})).resolves.toBeUndefined();
    } finally {
      if (priorHome === undefined) delete process.env.FIELDWISE_DATA_HOME;
      else process.env.FIELDWISE_DATA_HOME = priorHome;
      if (priorNielsen === undefined) delete process.env.NIELSEN_DATA_DIR;
      else process.env.NIELSEN_DATA_DIR = priorNielsen;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
