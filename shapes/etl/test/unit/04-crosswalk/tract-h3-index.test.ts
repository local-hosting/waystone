import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildTractToH3R1FromFeatures,
  buildTractToH3R1FromGazetteerSync,
  invertTractToH3R1,
  normalizeTractGeoid,
} from '../../../src/crosswalk/tract-h3-index.js';

describe('tract-h3-index', () => {
  it('normalizes tract GEOIDs to 11 digits', () => {
    expect(normalizeTractGeoid('1001020100')).toBe('01001020100');
  });

  it('assigns tract centroids to compact H3 r1 cells', () => {
    const tractToH3 = buildTractToH3R1FromFeatures([
      {
        properties: { geoid: '01001020100' },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-86.5, 32.4],
              [-86.4, 32.4],
              [-86.4, 32.5],
              [-86.5, 32.5],
              [-86.5, 32.4],
            ],
          ],
        },
      },
    ]);

    expect(Object.keys(tractToH3)).toEqual(['01001020100']);
    expect(tractToH3['01001020100']).toMatch(/^[0-9a-f]+$/);
  });

  it('assigns gazetteer internal points to compact H3 r1 cells', () => {
    const gazetteer = [
      'USPS\tGEOID\tALAND\tAWATER\tALAND_SQMI\tAWATER_SQMI\tINTPTLAT\tINTPTLONG',
      'AL\t01001020100\t9825303\t28435\t3.794\t0.011\t32.4819731\t-86.4915648',
    ].join('\n');

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tract-gaz-'));
    const gazPath = path.join(tmpDir, 'gazetteer.txt');
    fs.writeFileSync(gazPath, gazetteer);

    const tractToH3 = buildTractToH3R1FromGazetteerSync(gazPath);
    expect(Object.keys(tractToH3)).toEqual(['01001020100']);
    expect(tractToH3['01001020100']).toMatch(/^[0-9a-f]+$/);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('inverts tract-to-h3 into h3-r1-to-tracts', () => {
    const inverted = invertTractToH3R1({
      '01001020100': '812a3',
      '01001020200': '812a3',
      '06037137000': '812bfffff',
    });
    expect(inverted['812a3']).toEqual(['01001020100', '01001020200']);
    expect(inverted['812bfffff']).toEqual(['06037137000']);
  });
});
