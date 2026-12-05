import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { buildCountryBoundaryFeature } from '../../../layers/state/build-country-boundary.js';
import { buildStateBoundariesFromCounties } from '../../../layers/state/build-state-boundaries.js';
import { buildCanadaProvinceCdnCollection } from '../../../layers/province/canada-province-cdn-feature.js';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { CountyFeature } from '../../../src/types/county-feature.js';
import { COUNTRY_OUTLINE_MAX_RING_POINTS } from '../../../core/publish/globe-shape-vertex-budget.js';

const boxA = [
  [-100, 30],
  [-99, 30],
  [-99, 31],
  [-100, 31],
  [-100, 30],
];
const boxB = [
  [-99, 30],
  [-98, 30],
  [-98, 31],
  [-99, 31],
  [-99, 30],
];

describe('buildCountryBoundaryFeature', () => {
  it('dissolves admin-1 divisions into one national feature', () => {
    const feature = buildCountryBoundaryFeature(
      {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { stateCode: 'tx' },
            geometry: { type: 'Polygon', coordinates: [boxA] },
          },
          {
            type: 'Feature',
            properties: { stateCode: 'ok' },
            geometry: { type: 'Polygon', coordinates: [boxB] },
          },
        ],
      },
      'us'
    );

    expect(feature.type).toBe('Feature');
    expect(feature.properties?.country).toBe('us');
    expect(feature.geometry.type === 'Polygon' || feature.geometry.type === 'MultiPolygon').toBe(
      true
    );
  });

  it('dissolves real US states into a contiguous lower-48 outline', () => {
    const countiesPath = path.join(
      process.cwd(),
      'data/compile/us-crosswalk/shapes/counties/all.json'
    );
    if (!fs.existsSync(countiesPath)) return;

    const raw = JSON.parse(fs.readFileSync(countiesPath, 'utf8')) as {
      features?: CountyFeature[];
    };
    const states = buildStateBoundariesFromCounties(raw.features ?? []);
    const feature = buildCountryBoundaryFeature(states, 'us');
    const geometry = feature.geometry;

    const rings =
      geometry.type === 'Polygon'
        ? [geometry.coordinates[0]!]
        : geometry.coordinates.map((polygon) => polygon[0]!);

    const conusRing = rings.find((ring) => {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      for (const [x, y] of ring) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
      }
      return minX > -130 && maxX < -60 && minY < 30;
    });
    expect(conusRing).toBeDefined();

    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of conusRing!) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }

    expect(minY).toBeLessThan(26);
    expect(maxY).toBeGreaterThan(48);
    expect(conusRing!.length).toBeGreaterThan(100);
    expect(conusRing!.length).toBeLessThanOrEqual(COUNTRY_OUTLINE_MAX_RING_POINTS + 1);
  }, 60_000);

  it('keeps major Canadian landmasses in the national outline', () => {
    const provincesPath = path.join(process.cwd(), 'data/ingest/canada/states/all.json');
    if (!fs.existsSync(provincesPath)) return;

    const raw = JSON.parse(fs.readFileSync(provincesPath, 'utf8')) as {
      features?: Feature<Polygon | MultiPolygon>[];
    };
    const provinces = buildCanadaProvinceCdnCollection(raw.features ?? []);
    const feature = buildCountryBoundaryFeature(provinces, 'ca');
    const geometry = feature.geometry;

    expect(geometry.type).toBe('MultiPolygon');
    if (geometry.type !== 'MultiPolygon') return;

    expect(geometry.coordinates.length).toBeGreaterThan(1);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const polygon of geometry.coordinates) {
      for (const [x, y] of polygon[0] ?? []) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }

    expect(minX).toBeLessThan(-130);
    expect(maxX).toBeGreaterThan(-55);
    expect(minY).toBeLessThan(50);
    expect(maxY).toBeGreaterThan(70);
  }, 60_000);
});
