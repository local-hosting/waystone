import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildDmaFeatureCollection,
  buildDmaPmtilesForLocker,
  resolveTippecanoeBin,
} from '../../../host/publish/build-dma-pmtiles.js';

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

const testRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('buildDmaPmtilesForLocker', () => {
  it('builds a FeatureCollection with slug properties', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-pmtiles-'));
    writeJson(path.join(tmp, 'austin.json'), {
      slug: 'austin',
      name: 'Austin, TX',
      geometry: { type: 'Polygon', coordinates: [testRing] },
    });

    const fc = buildDmaFeatureCollection(tmp);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0]?.properties?.slug).toBe('austin');
    expect(fc.features[0]?.id).toBe('austin');
  });

  it('skips when skipTiles is set', () => {
    const result = buildDmaPmtilesForLocker({ skipTiles: true });
    expect(result.ok).toBe(false);
    expect(result.warning).toBe('skipped');
  });

  it('returns base64 PMTiles payload when tippecanoe is available', () => {
    if (!resolveTippecanoeBin()) return;

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-pmtiles-'));
    writeJson(path.join(tmp, 'austin.json'), {
      slug: 'austin',
      name: 'Austin, TX',
      geometry: { type: 'Polygon', coordinates: [testRing] },
    });

    const result = buildDmaPmtilesForLocker({ sourceDir: tmp });
    expect(result.ok).toBe(true);
    expect(result.built?.manifest.bytes).toBeGreaterThan(0);
    expect(result.built?.parts.length).toBeGreaterThan(0);
    expect(result.built?.manifest.sourceLayer).toBe('dma');
    expect(result.built?.manifest.encoding).toBe('locker-shard');
  });
});
