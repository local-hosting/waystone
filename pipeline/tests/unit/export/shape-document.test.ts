import { describe, expect, it } from 'vitest';
import { shapeDocumentLabel, toGeoJsonFeatures } from '../../../src/export/view/shape-document.js';

describe('shape-document', () => {
  it('maps H3 crosswalk shards to a hex polygon', () => {
    const raw = {
      version: 1,
      resolution: 3,
      cellId: '830c06',
      zips: ['99753'],
    };
    const features = toGeoJsonFeatures(raw);
    expect(features.length).toBe(1);
    expect(features[0]?.geometry?.type).toBe('Polygon');
    expect(shapeDocumentLabel('/cell/r3/830c06', raw, features)).toContain('830c06');
  });

  it('flattens unified cell layer bundles', () => {
    const raw = {
      version: 1,
      cellId: '830c06',
      resolution: 3,
      layers: {
        county: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [-170, 63] },
              properties: { fips: '02158' },
            },
          ],
        },
      },
    };
    const features = toGeoJsonFeatures(raw);
    expect(features.length).toBe(1);
    expect(shapeDocumentLabel('/cell/830c06.json', raw, features)).toContain('830c06');
  });

  it('passes through feature collections', () => {
    const raw = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { id: 'x' },
        },
      ],
    };
    const features = toGeoJsonFeatures(raw);
    expect(features.length).toBe(1);
    expect(features[0]?.properties?.id).toBe('x');
  });

  it('rejects unsupported json payloads', () => {
    expect(() => toGeoJsonFeatures({ foo: 'bar' })).toThrow(/unsupported shape json format/i);
  });
});
