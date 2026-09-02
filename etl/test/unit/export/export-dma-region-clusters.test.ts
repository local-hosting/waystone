import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { exportDmaRegionClusters } from '../../../layers/market/export-dma-region-clusters.js';
import { globeDmaRegionShardUrl } from '../../../../app/paths-node.js';

const testRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('exportDmaRegionClusters', () => {
  it('writes macro-region shards and cluster index', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-region-'));
    const nielsenDir = path.join(tmp, 'nielsen');
    const destDir = path.join(tmp, 'out', 'markets', 'dma');
    fs.mkdirSync(nielsenDir, { recursive: true });

    fs.writeFileSync(
      path.join(nielsenDir, 'austin.json'),
      JSON.stringify({
        slug: 'austin',
        name: 'Austin, TX',
        geometry: { type: 'Polygon', coordinates: [testRing] },
      })
    );
    fs.writeFileSync(
      path.join(nielsenDir, 'dallas.json'),
      JSON.stringify({
        slug: 'dallas',
        name: 'Dallas, TX',
        geometry: { type: 'Polygon', coordinates: [testRing] },
      })
    );
    fs.writeFileSync(
      path.join(nielsenDir, 'chicago.json'),
      JSON.stringify({
        slug: 'chicago',
        name: 'Chicago, IL',
        geometry: { type: 'Polygon', coordinates: [testRing] },
      })
    );

    const dmaRegionMap = {
      austin: 'texas-la' as const,
      dallas: 'texas-la' as const,
      chicago: 'midwest' as const,
    };

    const result = exportDmaRegionClusters({
      sourceDir: nielsenDir,
      destDir,
      dmaRegionMap,
      marketCells: {
        austin: ['82278ffffffffff'],
        dallas: ['8227affffffffff'],
        chicago: ['8228fffffffffff'],
      },
    });

    expect(result.skipped).toBe(false);
    expect(result.regionCount).toBe(2);
    expect(result.marketCount).toBe(3);
    expect(fs.existsSync(path.join(destDir, 'regions', 'index.json'))).toBe(true);
    expect(fs.existsSync(path.join(destDir, 'regions', 'texas-la.json'))).toBe(true);
    expect(fs.existsSync(path.join(destDir, 'regions', 'midwest.json'))).toBe(true);

    const index = JSON.parse(
      fs.readFileSync(path.join(destDir, 'regions', 'index.json'), 'utf8')
    ) as {
      version: number;
      entries: { regionId: string; markets: string[]; bbox?: number[] }[];
      h3CellRegions: Record<string, string>;
    };

    expect(index.version).toBe(1);
    expect(index.entries).toHaveLength(2);
    expect(index.entries.find((entry) => entry.regionId === 'texas-la')?.markets).toEqual([
      'austin',
      'dallas',
    ]);
    expect(index.entries[0]?.bbox).toHaveLength(4);
    expect(Object.keys(index.h3CellRegions).length).toBeGreaterThan(0);
    expect(globeDmaRegionShardUrl('texas-la')).toBe('/country/us/market/dma/regions/texas-la.json');
  });
});
