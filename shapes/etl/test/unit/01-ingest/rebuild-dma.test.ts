import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { rebuildNielsenDmaFromCounties } from '../../../adapters/nielsen/rebuild-dma.js';
import { parseNielsenDma } from '../../../adapters/nielsen/export.js';

const testRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('rebuildNielsenDmaFromCounties', () => {
  it('dissolves counties sharing a dmaSlug into one shape file', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rebuild-dma-'));
    const countiesPath = path.join(tmp, 'counties', 'all.json');
    const destDir = path.join(tmp, 'nielsen');
    fs.mkdirSync(path.dirname(countiesPath), { recursive: true });

    fs.writeFileSync(
      countiesPath,
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [testRing] },
            properties: {
              fips: '48453',
              countyName: 'Travis',
              dmaSlug: 'austin',
              dmaName: 'Austin, TX',
            },
          },
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-97.2, 30.0],
                  [-97.3, 30.0],
                  [-97.3, 30.1],
                  [-97.2, 30.1],
                  [-97.2, 30.0],
                ],
              ],
            },
            properties: {
              fips: '48491',
              countyName: 'Williamson',
              dmaSlug: 'austin',
              dmaName: 'Austin, TX',
            },
          },
        ],
      })
    );

    const count = rebuildNielsenDmaFromCounties({ countiesPath, destDir });
    expect(count).toBe(1);

    const parsed = parseNielsenDma(path.join(destDir, 'austin.json'));
    expect(parsed?.slug).toBe('austin');
    expect(parsed?.name).toBe('Austin, TX');
    expect(parsed?.geometry.type).toMatch(/Polygon/);
  });
});
