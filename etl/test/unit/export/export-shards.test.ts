import { describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { writeGeoJsonFeatureShards } from '../../../layers/cell/export-shards.js';

describe('globe dist export shards', () => {
  it('writes extensionless feature shards by key', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-shards-'));
    const count = writeGeoJsonFeatureShards(
      tmp,
      [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { zip: '01009', medianAge: 31 },
        },
      ],
      (properties) => (typeof properties?.zip === 'string' ? properties.zip : undefined)
    );

    expect(count).toEqual({ written: 1, skipped: 0 });
    expect(fs.existsSync(path.join(tmp, '01009'))).toBe(true);
    const raw = JSON.parse(fs.readFileSync(path.join(tmp, '01009'), 'utf8')) as {
      type: string;
      properties: { zip: string; medianAge: number };
    };
    expect(raw.type).toBe('Feature');
    expect(raw.properties.zip).toBe('01009');
  });
});
