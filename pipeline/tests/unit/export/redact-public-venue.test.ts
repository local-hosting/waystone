import { describe, expect, it } from 'vitest';
import { PLATFORM_H3_RESOLUTION } from '../../../src/h3-resolution.js';
import { latLngToCell } from 'h3-js';
import {
  dedupePublicVenueFeatures,
  redactPublicVenueFeature,
} from '../../../src/export/redact-public-venue.js';

describe('redact public venue features', () => {
  it('keeps coordinates plus h3 and type only', () => {
    const redacted = redactPublicVenueFeature(
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
        properties: {
          slug: 'secret-store',
          brand: 'retail',
          name: 'Retail - Secret',
        },
      },
      'electronics_store'
    );
    expect(redacted).toEqual({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
      properties: {
        h3: latLngToCell(38.25, -85.75, PLATFORM_H3_RESOLUTION),
        type: 'electronics_store',
      },
    });
  });

  it('dedupes by h3 cell', () => {
    const a = redactPublicVenueFeature(
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
        properties: { brand: 'retail' },
      },
      'electronics_store'
    )!;
    const b = redactPublicVenueFeature(
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-85.7501, 38.2501] },
        properties: { brand: 'bravo' },
      },
      'electronics_store'
    )!;
    expect(dedupePublicVenueFeatures([a, b])).toHaveLength(1);
  });
});
