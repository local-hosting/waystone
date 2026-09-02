import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { latLngToCell } from 'h3-js';
import { compactH3CellId } from '../../../../app/paths-node.js';
import {
  exportCellLayerBundles,
  groupCountyFeaturesByH3Cell,
  groupDmaFeaturesByH3Cell,
} from '../../../layers/cell/export-cell-layers.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';
import type { Geometry } from 'geojson';
import { ingestPath } from '../../../src/pipeline/workspace/data-home.js';

describe('exportCellLayerBundles', () => {

  it('assigns county to every h3 cell the polygon covers, not centroid only', () => {
    const features: CountyFeature[] = [
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-96, 41],
              [-90, 41],
              [-90, 44],
              [-96, 44],
              [-96, 41],
            ],
          ],
        },
        properties: { fips: '19000', name: 'Iowa chunk' },
      },
    ];

    const grouped = groupCountyFeaturesByH3Cell(features, 3);
    expect(grouped.size).toBeGreaterThan(1);
    for (const bucket of grouped.values()) {
      expect(bucket).toHaveLength(1);
      expect(bucket[0]?.properties?.fips).toBe('19000');
    }
  });

  it.skipIf(!fs.existsSync(path.join(ingestPath('nielsen'), 'anchorage.json')))('maps anchorage DMA to Alaska h3 cells when polygon tessellation is empty at r1', () => {
    const anchoragePath = path.join(ingestPath('nielsen'), 'anchorage.json');
    const raw = JSON.parse(fs.readFileSync(anchoragePath, 'utf8')) as {
      geometry: Geometry;
    };
    const grouped = groupDmaFeaturesByH3Cell(
      [{ slug: 'anchorage', name: 'Anchorage', geometry: raw.geometry as { type: string; coordinates: unknown } }],
      { anchorage: 'northwest' },
      1
    );
    const cellIds = [...grouped.keys()].sort();
    expect(cellIds).toContain('810c7');
    expect(cellIds).not.toContain('8112');
    expect(cellIds).not.toContain('81227');
  });

  it('writes unified cell bundle with county and dma layers', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cell-layers-'));
    const features: CountyFeature[] = [
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-97.8, 30.2],
              [-97.6, 30.2],
              [-97.6, 30.4],
              [-97.8, 30.4],
              [-97.8, 30.2],
            ],
          ],
        },
        properties: { fips: '48453', name: 'Travis' },
      },
    ];
    const cellId = compactH3CellId(latLngToCell(30.3, -97.7, 4));
    const dmaRegionMap = { austin: 'south' as const };
    const dmaShapes = [
      {
        slug: 'austin',
        name: 'Austin',
        geometry: features[0]!.geometry!,
      },
    ];

    const grouped = groupDmaFeaturesByH3Cell(dmaShapes, dmaRegionMap, 4);
    expect(grouped.get(cellId!)?.length).toBe(1);

    const dmaDir = path.join(destRoot, 'dma');
    fs.mkdirSync(dmaDir, { recursive: true });
    fs.writeFileSync(
      path.join(dmaDir, 'austin.json'),
      JSON.stringify({ slug: 'austin', name: 'Austin', geometry: features[0]!.geometry })
    );

    const result = exportCellLayerBundles({
      destRoot,
      countyFeatures: features,
      dmaRegionMap,
      dmaSourceDir: dmaDir,
      resolutions: [4],
    });
    expect(result.bundleCount).toBe(1);

    const catalog = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'h3/index.json'), 'utf8')
    );
    expect(catalog.geometry?.bundleCount).toBe(1);

    const bundlePath = path.join(destRoot, 'h3', 'r4', `${cellId}.json`);
    expect(fs.existsSync(bundlePath)).toBe(true);
    const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
    expect(bundle.version).toBe(2);
    expect(bundle.county.features).toHaveLength(1);
    expect(bundle.dma.features).toHaveLength(1);

    fs.rmSync(destRoot, { recursive: true, force: true });
  });
});
