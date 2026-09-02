import { describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  buildStateBoundariesFromCounties,
  MULTIPOLYGON_STATE_CODES,
  STATE_SIMPLIFY_TOLERANCE_M,
  stateOutlineGeometryStats,
} from '../../../layers/state/build-state-boundaries.js';
import { STATE_OUTLINE_MAX_RING_POINTS } from '../../../core/publish/globe-shape-vertex-budget.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';

function square(minX: number, minY: number) {
  return {
    type: 'Polygon' as const,
    coordinates: [
      [
        [minX, minY],
        [minX + 1, minY],
        [minX + 1, minY + 1],
        [minX, minY + 1],
        [minX, minY],
      ],
    ],
  };
}

function outerRing(geometry: { type: string; coordinates: unknown } | undefined): number[][] | null {
  if (!geometry) return null;
  if (geometry.type === 'Polygon') {
    return (geometry.coordinates as number[][][])[0] ?? null;
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as number[][][][])[0]?.[0] ?? null;
  }
  return null;
}

describe('buildStateBoundariesFromCounties', () => {
  it('dissolves counties into one feature per state', () => {
    const features: CountyFeature[] = [
      {
        type: 'Feature',
        geometry: square(0, 0),
        properties: { fips: '48001', countyName: 'A' },
      },
      {
        type: 'Feature',
        geometry: square(1, 0),
        properties: { fips: '48003', countyName: 'B' },
      },
      {
        type: 'Feature',
        geometry: square(0, 0),
        properties: { fips: '21001', countyName: 'C' },
      },
    ];

    const states = buildStateBoundariesFromCounties(features);
    expect(states.features).toHaveLength(2);
    const codes = states.features.map((f) => f.properties?.stateCode).sort();
    expect(codes).toEqual(['ky', 'tx']);
  });

  it('keeps shared county borders aligned between adjacent states', () => {
    const sharedLon = -98;
    const westCounty: CountyFeature = {
      type: 'Feature',
      properties: { fips: '20001', countyName: 'West' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [sharedLon, 37],
            [-99, 37],
            [-99, 38],
            [sharedLon, 38],
            [sharedLon, 37],
          ],
        ],
      },
    };
    const eastCounty: CountyFeature = {
      type: 'Feature',
      properties: { fips: '20003', countyName: 'East' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-97, 37],
            [sharedLon, 37],
            [sharedLon, 38],
            [-97, 38],
            [-97, 37],
          ],
        ],
      },
    };
    const neighborCounty: CountyFeature = {
      type: 'Feature',
      properties: { fips: '40001', countyName: 'Oklahoma' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-98.5, 36],
            [-97.5, 36],
            [-97.5, 37],
            [-98.5, 37],
            [-98.5, 36],
          ],
        ],
      },
    };

    const states = buildStateBoundariesFromCounties([westCounty, eastCounty, neighborCounty]);
    const ks = states.features.find((feature) => feature.properties?.stateCode === 'ks');
    const ok = states.features.find((feature) => feature.properties?.stateCode === 'ok');
    expect(ks).toBeDefined();
    expect(ok).toBeDefined();

    const collectBorderLats = (ring: number[][] | null, lon: number) =>
      [
        ...new Set(
          (ring ?? [])
            .filter(([x]) => Math.abs(x - lon) < 1e-5)
            .map(([, lat]) => Number(lat.toFixed(5)))
        ),
      ].sort((a, b) => a - b);

    expect(collectBorderLats(outerRing(ks?.geometry), sharedLon)).toEqual([37, 38]);
    expect(collectBorderLats(outerRing(ok?.geometry), sharedLon)).toEqual([]);
  });

  it('does not leave spurious interior rings after dissolve', () => {
    const features: CountyFeature[] = [
      {
        type: 'Feature',
        geometry: square(0, 0),
        properties: { fips: '20001', countyName: 'A' },
      },
      {
        type: 'Feature',
        geometry: square(1, 0),
        properties: { fips: '20003', countyName: 'B' },
      },
      {
        type: 'Feature',
        geometry: square(0, 1),
        properties: { fips: '20005', countyName: 'C' },
      },
      {
        type: 'Feature',
        geometry: square(1, 1),
        properties: { fips: '20007', countyName: 'D' },
      },
    ];

    const states = buildStateBoundariesFromCounties(features);
    const ks = states.features.find((feature) => feature.properties?.stateCode === 'ks');
    expect(ks?.geometry?.type).toBe('Polygon');
    if (ks?.geometry?.type === 'Polygon') {
      expect(ks.geometry.coordinates).toHaveLength(1);
    }
  });
});

describe('STATE_SIMPLIFY_TOLERANCE_M', () => {
  it('is zero so shared county arcs stay aligned', () => {
    expect(STATE_SIMPLIFY_TOLERANCE_M).toBe(0);
  });
});

describe('buildStateBoundariesFromCounties (crosswalk counties)', () => {
  const countiesPath = path.join(
    process.cwd(),
    'adapters/census/build/us-geo-index/shapes/counties/all.json'
  );

  it('dissolves Texas as a single exterior ring polygon', () => {
    if (!fs.existsSync(countiesPath)) return;

    const raw = JSON.parse(fs.readFileSync(countiesPath, 'utf8')) as {
      features?: CountyFeature[];
    };
    const states = buildStateBoundariesFromCounties(raw.features ?? []);
    const tx = states.features.find((feature) => feature.properties?.stateCode === 'tx');
    expect(tx).toBeDefined();

    const stats = stateOutlineGeometryStats(tx!.geometry);
    expect(stats.type).toBe('Polygon');
    expect(stats.parts).toBe(1);
    expect(stats.interiorRings).toBe(0);

    const ring =
      tx!.geometry.type === 'Polygon'
        ? tx!.geometry.coordinates[0]
        : tx!.geometry.coordinates[0]?.[0];
    expect(ring?.length ?? 0).toBeLessThanOrEqual(STATE_OUTLINE_MAX_RING_POINTS + 1);
    expect(ring?.length ?? 0).toBeLessThanOrEqual(STATE_OUTLINE_MAX_RING_POINTS + 1);
  }, 60_000);

  it('keeps all-state ring totals under MapLibre tile segment budget', () => {
    if (!fs.existsSync(countiesPath)) return;

    const raw = JSON.parse(fs.readFileSync(countiesPath, 'utf8')) as {
      features?: CountyFeature[];
    };
    const states = buildStateBoundariesFromCounties(raw.features ?? []);
    let total = 0;
    for (const feature of states.features) {
      const geometry = feature.geometry;
      if (geometry.type === 'Polygon') {
        total += geometry.coordinates[0]?.length ?? 0;
      } else {
        for (const polygon of geometry.coordinates) {
          total += polygon[0]?.length ?? 0;
        }
      }
    }
    expect(total).toBeLessThan(75_000);
  }, 60_000);

  it('keeps continental states as exterior-only polygons', () => {
    if (!fs.existsSync(countiesPath)) return;

    const raw = JSON.parse(fs.readFileSync(countiesPath, 'utf8')) as {
      features?: CountyFeature[];
    };
    const states = buildStateBoundariesFromCounties(raw.features ?? []);

    for (const feature of states.features) {
      const stateCode = String(feature.properties?.stateCode ?? '');
      if (MULTIPOLYGON_STATE_CODES.has(stateCode)) continue;

      const stats = stateOutlineGeometryStats(feature.geometry);
      expect(stats.interiorRings, stateCode).toBe(0);
      expect(stats.type, stateCode).toBe('Polygon');
      expect(stats.parts, stateCode).toBe(1);
    }
  }, 60_000);
});
