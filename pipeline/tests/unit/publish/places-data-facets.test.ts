import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  readPlacesDataCohortsIndex,
  readPlacesDataRatingsIndex,
  readPlacesDataSegmentsIndex,
  readPlacesDataServicesIndex,
  venuesFacetsBuildReady,
} from '../../../host/publish/places-data-facets.js';
import { venuesCatalogLockerItems } from '../../../host/publish/read-build.js';

const prevBuild = process.env.PLACES_DATA_BUILD;
const prevPublic = process.env.PLACES_DATA_PUBLIC_DIR;

afterEach(() => {
  if (prevBuild === undefined) delete process.env.PLACES_DATA_BUILD;
  else process.env.PLACES_DATA_BUILD = prevBuild;
  if (prevPublic === undefined) delete process.env.PLACES_DATA_PUBLIC_DIR;
  else process.env.PLACES_DATA_PUBLIC_DIR = prevPublic;
});

describe('places-data-facets', () => {
  it('reads services and ratings from PLACES_DATA_BUILD', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-facets-'));
    fs.mkdirSync(path.join(tmp, 'public', 'services'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public', 'ratings'), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, 'public', 'services', 'index.json'),
      JSON.stringify({ retail: { fiber: ['a'] } })
    );
    fs.writeFileSync(
      path.join(tmp, 'public', 'ratings', 'index.json'),
      JSON.stringify({ retail: { '4': ['b'] } })
    );

    process.env.PLACES_DATA_BUILD = tmp;
    expect(venuesFacetsBuildReady()).toBe(true);
    expect(readPlacesDataServicesIndex()).toEqual({ retail: { fiber: ['a'] } });
    expect(readPlacesDataRatingsIndex()).toEqual({ retail: { '4': ['b'] } });
  });

  it('reads cohorts and segments from internal/admin tiers', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-rollups-'));
    fs.mkdirSync(path.join(tmp, 'internal', 'cohorts'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'admin', 'segments'), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, 'internal', 'cohorts', 'index.json'),
      JSON.stringify({ retail: { urban: ['c'] } })
    );
    fs.writeFileSync(
      path.join(tmp, 'admin', 'segments', 'index.json'),
      JSON.stringify({ byVenue: { retail: { c: { primary: 'p' } } } })
    );

    process.env.PLACES_DATA_BUILD = tmp;
    expect(readPlacesDataCohortsIndex()).toEqual({ retail: { urban: ['c'] } });
    expect(readPlacesDataSegmentsIndex()?.byVenue?.retail?.c).toEqual({
      primary: 'p',
    });
  });

  it('publishes platform.ref.services and platform.ref.ratings on venues catalog', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-facet-pub-'));
    fs.mkdirSync(path.join(tmp, 'public', 'brands'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public', 'services'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'public', 'ratings'), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, 'public', 'brands', 'index.json'),
      JSON.stringify({ retail: ['a'] })
    );
    fs.writeFileSync(
      path.join(tmp, 'public', 'services', 'index.json'),
      JSON.stringify({ retail: { fiber: ['a'] } })
    );
    fs.writeFileSync(
      path.join(tmp, 'public', 'ratings', 'index.json'),
      JSON.stringify({ retail: { '4': ['a'] } })
    );

    process.env.PLACES_DATA_BUILD = tmp;
    process.env.PLACES_DATA_PUBLIC_DIR = path.join(tmp, 'public');

    const items = venuesCatalogLockerItems();
    expect(items.some(i => i.key === 'platform.ref.services')).toBe(true);
    expect(items.some(i => i.key === 'platform.ref.ratings')).toBe(true);
  });
});
