import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { exportCensusZips } from '../../../adapters/census/export.js';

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

describe('exportCensusZips', () => {
  it('exports geo-only ZIP shards from ZCTA shapes', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'census-export-'));
    const zctaSrc = path.join(tmp, 'zcta/all.json');
    const destDir = path.join(tmp, 'out/zip');

    writeJson(zctaSrc, {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [testRing] },
          properties: { zip: '01583', state: 'MA' },
        },
      ],
    });

    const result = exportCensusZips({ zctaSrc, destDir });

    expect(result).toEqual({ zipCount: 1, zipCodes: ['01583'] });
    const feature = JSON.parse(
      fs.readFileSync(path.join(destDir, '01583'), 'utf8')
    ) as { properties?: Record<string, unknown> };
    expect(feature.properties).toEqual({ zip: '01583' });
    expect(feature.properties).not.toHaveProperty('medianAge');
    expect(feature.properties).not.toHaveProperty('medianHouseholdIncome');
  });
});
