import { describe, expect, it } from 'vitest';
import {
  shapeDocumentJsonPanelContent,
  shapeDocumentLabel,
  toGeoJsonFeatures,
} from '../../../src/export/view/shape-document.js';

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
    expect(shapeDocumentLabel('/h3/r3/830c06', raw, features)).toContain('830c06');
  });

  it('maps v2 H3 crosswalk shards to a hex polygon', () => {
    const raw = {
      version: 2,
      resolution: 0,
      cellId: '800d',
      zips: ['99501', '99502'],
    };
    const features = toGeoJsonFeatures(raw);
    expect(features.length).toBe(1);
    expect(features[0]?.geometry?.type).toBe('Polygon');
    expect(shapeDocumentLabel('/h3/r0/800d', raw, features)).toContain('800d');
    expect(shapeDocumentLabel('/h3/r0/800d', raw, features)).toContain('2 ZIPs');
  });

  it('flattens v2 cell geometry shards with top-level county/dma collections', () => {
    const raw = {
      version: 2,
      resolution: 3,
      cellId: '830c06',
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
    };
    const features = toGeoJsonFeatures(raw);
    expect(features.length).toBe(1);
    expect(shapeDocumentLabel('/h3/r3/830c06', raw, features)).toContain('830c06');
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
    expect(shapeDocumentLabel('/h3/830c06.json', raw, features)).toContain('830c06');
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


  it('shows derived GeoJSON in the panel for H3 crosswalk shards', () => {
    const raw = {
      version: 1,
      resolution: 3,
      cellId: '830c05',
      zips: ['99741', '99754'],
    };
    const features = toGeoJsonFeatures(raw);
    const panel = shapeDocumentJsonPanelContent(raw, features);
    expect(panel.kind).toBe('geojson');
    expect(panel.display).toMatchObject({
      type: 'Feature',
      geometry: { type: 'Polygon' },
      properties: expect.objectContaining({
        cellId: '830c05',
        zipCount: 2,
      }),
    });
  });

  it('rejects unsupported json payloads', () => {
    expect(() => toGeoJsonFeatures({ foo: 'bar' })).toThrow(/unsupported shape json format/i);
  });
});
