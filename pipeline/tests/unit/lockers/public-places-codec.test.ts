import { describe, expect, it } from 'vitest';
import {
  decodePublicPlacesEnvelope,
  encodePublicPlacesEnvelope,
  toPublicPlacePoint,
} from '../../../host/lockers/public-places-codec.js';
import { slugToBrandIndex } from '../../../host/lockers/types/public-place-geopoint.js';

describe('public-places-codec', () => {
  it('round-trips protobuf without brand on wire', () => {
    const points = [
      {
        slug: 'dallas-tx-2293-914',
        lng: -96.72,
        lat: 32.82,
        googlePlaceId: 'ChIJUaMHhaGhToYR_P2fQP4zVyk',
      },
      { slug: 'abbeville-la-bravo-122389', lng: -92.13, lat: 29.97 },
    ];
    const envelope = encodePublicPlacesEnvelope('electronics_store', points);
    const decoded = decodePublicPlacesEnvelope(envelope);
    expect(decoded.points[0]).toEqual(points[0]);
    expect(decoded.points[1]?.googlePlaceId).toBeUndefined();
  });

  it('resolves brand from catalog slug index at hydrate', () => {
    const brands = {
      bravo: ['dallas-tx-2293-914'],
      bravo: ['abbeville-la-bravo-122389'],
    };
    const index = slugToBrandIndex(brands);
    expect(index.get('dallas-tx-2293-914')).toBe('bravo');
    expect(index.get('abbeville-la-bravo-122389')).toBe('bravo');
  });

  it('maps feature to PublicPlacePoint without brand', () => {
    const point = toPublicPlacePoint({
      geometry: { coordinates: [-96.7, 32.8] },
      properties: { slug: 'x', brand: 'bravo', 'id:google-place': 'ChIJabc' },
    });
    expect(point).toEqual({
      slug: 'x',
      lng: -96.7,
      lat: 32.8,
      googlePlaceId: 'ChIJabc',
    });
  });
});
