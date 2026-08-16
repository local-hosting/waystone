import { describe, expect, it } from 'vitest';
import {
  deriveCountyNormalsFromMigration,
  roughCountyNormals,
} from '../../../host/stacks/weather-conus/derive-normals.js';

describe('weather derive normals', () => {
  it('assigns warmer highs for southern latitudes', () => {
    const south = roughCountyNormals(30);
    const north = roughCountyNormals(48);
    expect(south.avgHighF).toBeGreaterThan(north.avgHighF);
  });

  it('derives one feature per migration county', () => {
    const migration = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          geometry: {
            type: 'Polygon' as const,
            coordinates: [
              [
                [-85.8, 31.6],
                [-85.4, 31.6],
                [-85.4, 31.2],
                [-85.8, 31.2],
                [-85.8, 31.6],
              ],
            ],
          },
          properties: {
            fips: '01045',
            dmaSlug: 'dothan',
            migrationScore: 0.8,
            pop: 1000,
            rate: 0.1,
            inbound: 100,
          },
        },
      ],
    };
    const normals = deriveCountyNormalsFromMigration(migration);
    expect(normals.features).toHaveLength(1);
    expect(normals.features[0]?.properties.fips).toBe('01045');
    expect(normals.features[0]?.properties.avgHighF).toBeGreaterThan(0);
  });
});
