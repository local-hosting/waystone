import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  assertGlobeGeoJsonGate,
  runGlobeGeoJsonGate,
  validateShapesCdnCountiesDocument,
  validateShapesCdnMarketDocument,
  validateShapesCdnStatesDocument,
  validateShapesCdnStateShardDocument,
  MAPLIBRE_RING_VERTEX_BUDGET,
} from '../../../core/deploy/validate-globe-shapes.js';

const closedRing = [
  [-97.0, 30.0],
  [-97.1, 30.0],
  [-97.1, 30.1],
  [-97.0, 30.1],
  [-97.0, 30.0],
];

describe('globe dist geojson gate', () => {
  it('accepts county FeatureCollection polygons', () => {
    expect(
      validateShapesCdnCountiesDocument({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [closedRing] },
            properties: { fips: '48453' },
          },
        ],
      })
    ).toBeNull();
  });

  it('rejects empty county collections', () => {
    expect(
      validateShapesCdnCountiesDocument({
        type: 'FeatureCollection',
        features: [],
      })
    ).toMatch(/empty/i);
  });

  it('accepts market wrapper documents', () => {
    expect(
      validateShapesCdnMarketDocument({
        slug: 'austin',
        name: 'Austin, TX',
        geometry: { type: 'Polygon', coordinates: [closedRing] },
      })
    ).toBeNull();
  });

  it('rejects open polygon rings', () => {
    expect(
      validateShapesCdnMarketDocument({
        slug: 'bad',
        geometry: {
          type: 'Polygon',
          coordinates: [[[-97, 30], [-97.1, 30], [-97.1, 30.1]]],
        },
      })
    ).toMatch(/invalid/i);
  });

  it('validates files on disk', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-gate-'));
    const countiesFile = path.join(tmp, 'counties');
    fs.writeFileSync(
      countiesFile,
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [closedRing] },
            properties: {},
          },
        ],
      })
    );

    const gate = runGlobeGeoJsonGate({ countiesFile, marketFiles: [] });
    expect(gate.ok).toBe(true);
    expect(gate.checked).toBe(1);
  });

  it('rejects state rings over MapLibre vertex budget', () => {
    const hugeRing = Array.from({ length: MAPLIBRE_RING_VERTEX_BUDGET + 2 }, (_, i) => [i * 0.001, 30]);
    hugeRing.push(hugeRing[0]!);

    expect(
      validateShapesCdnStatesDocument({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [hugeRing] },
            properties: { stateCode: 'ak' },
          },
        ],
      })
    ).toMatch(/vertex budget/i);

    expect(
      validateShapesCdnStateShardDocument({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [hugeRing] },
        properties: { stateCode: 'ak' },
      })
    ).toMatch(/vertex budget/i);
  });

  it('throws aggregate gate errors', () => {
    expect(() =>
      assertGlobeGeoJsonGate({
        ok: false,
        checked: 1,
        errors: [{ path: '/tmp/a', kind: 'market', message: 'bad geometry' }],
      })
    ).toThrow(/geojson gate failed/i);
  });
});
