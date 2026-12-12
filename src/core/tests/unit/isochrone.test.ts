import { describe, expect, it } from 'vitest';
import {
  coordinateInIsochrone,
  IsochroneDrawParseError,
  parseIsochroneDrawParams,
} from '../../utils/isochrone';

describe('isochrone draw params', () => {
  it('applies defaults and validates a complete request', () => {
    expect(parseIsochroneDrawParams({
      lat: 37.5,
      lng: -85.5,
      sourceId: 'selection',
    })).toMatchObject({
      lat: 37.5,
      lng: -85.5,
      sourceId: 'selection',
      time: 15,
      mode: 'driving',
      render: 'polygon',
      h3Resolution: 7,
    });
  });

  it('accepts a point inside an isochrone polygon and rejects one outside', () => {
    const area = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: { contour: 20 },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [[
              [-97.8, 30.2],
              [-97.7, 30.2],
              [-97.7, 30.3],
              [-97.8, 30.3],
              [-97.8, 30.2],
            ]],
          },
        },
      ],
    };
    expect(coordinateInIsochrone(area, 30.25, -97.75)).toBe(true);
    expect(coordinateInIsochrone(area, 30.5, -97.75)).toBe(false);
    expect(coordinateInIsochrone(null, 30.25, -97.75)).toBe(false);
  });

  it('rejects invalid travel and coordinate values', () => {
    expect(() => parseIsochroneDrawParams({
      lat: 91,
      lng: -85,
      sourceId: 'selection',
    })).toThrow(IsochroneDrawParseError);
    expect(() => parseIsochroneDrawParams({
      lat: 37,
      lng: -85,
      sourceId: 'selection',
      mode: 'flight',
    })).toThrow(IsochroneDrawParseError);
  });
});
