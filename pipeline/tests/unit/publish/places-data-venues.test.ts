import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  listVenueBrandSlugs,
  readPlacesDataVenueGeopoints,
  venuesGeopointsBuildReady,
} from '../../../host/publish/places-data-venues.js';
import { venuesBrandItem } from '../../../host/publish/read-build.js';
import { PLATFORM_LOCKER_KEYS } from '../../../host/lockers/constants.js';

const prevVenues = process.env.PLACES_DATA_VENUES_DIR;

afterEach(() => {
  if (prevVenues === undefined) delete process.env.PLACES_DATA_VENUES_DIR;
  else process.env.PLACES_DATA_VENUES_DIR = prevVenues;
});

describe('places-data-venues', () => {
  it('reads labeled FeatureCollection for a brand', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-venues-'));
    const brandDir = path.join(tmp, 'att');
    fs.mkdirSync(brandDir, { recursive: true });
    fs.writeFileSync(
      path.join(brandDir, 'index.json'),
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
            properties: { slug: 'bravo:abc', brand: 'bravo', name: 'Test' },
          },
        ],
      })
    );

    process.env.PLACES_DATA_VENUES_DIR = tmp;
    expect(venuesGeopointsBuildReady()).toBe(true);
    expect(listVenueBrandSlugs()).toEqual(['att']);
    expect(readPlacesDataVenueGeopoints('att')?.features).toHaveLength(1);

    const item = venuesBrandItem('att');
    expect(item.key).toBe(PLATFORM_LOCKER_KEYS.platformRefVenues);
  });
});
