import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { exportDmaR2Clusters } from '../../../src/cdn/export-dma-r2-clusters.js';
import { globeDmaR2ClusterUrl } from '@corio-platforms/globe-static/paths/node';

const testRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('exportDmaR2Clusters', () => {
  it('writes r2 cluster shards and index from marketCells', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-r2-'));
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

    const cellA = '82278ffffffffff';
    const cellB = '8227affffffffff';
    const marketCells = {
      austin: [cellA],
      dallas: [cellA, cellB],
    };

    const result = exportDmaR2Clusters({
      sourceDir: nielsenDir,
      destDir,
      marketCells,
    });

    expect(result.skipped).toBe(false);
    expect(result.clusterCount).toBe(2);
    expect(result.marketCount).toBe(2);
    expect(fs.existsSync(path.join(destDir, 'r2', 'index.json'))).toBe(true);
    expect(result.entries).toHaveLength(2);

    const clusterFiles = fs
      .readdirSync(path.join(destDir, 'r2'))
      .filter((name) => name.endsWith('.json') && name !== 'index.json');
    expect(clusterFiles).toHaveLength(2);

    const multiMarket = result.entries.find((entry) => entry.marketCount === 2);
    expect(multiMarket).toBeDefined();
    const multiJson = JSON.parse(
      fs.readFileSync(
        path.join(destDir, 'r2', `${multiMarket!.cellId}.json`),
        'utf8'
      )
    ) as GeoJSON.FeatureCollection;
    expect(multiJson.features).toHaveLength(2);
    expect(globeDmaR2ClusterUrl(multiMarket!.cellId)).toBe(multiMarket!.url);
  });
});
