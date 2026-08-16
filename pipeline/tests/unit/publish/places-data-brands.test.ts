import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  readPlacesDataBrandsIndex,
  resolvePlacesDataPublicDir,
  venuesBrandsBuildReady,
} from '../../../host/publish/places-data-brands.js';
import { venuesCatalogLockerItems } from '../../../host/publish/read-build.js';

const prevPublic = process.env.PLACES_DATA_PUBLIC_DIR;

afterEach(() => {
  if (prevPublic === undefined) delete process.env.PLACES_DATA_PUBLIC_DIR;
  else process.env.PLACES_DATA_PUBLIC_DIR = prevPublic;
});

describe('places-data-brands', () => {
  it('reads brands index from PLACES_DATA_PUBLIC_DIR', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-brands-'));
    const brandsDir = path.join(tmp, 'brands');
    fs.mkdirSync(brandsDir, { recursive: true });
    fs.writeFileSync(
      path.join(brandsDir, 'index.json'),
      JSON.stringify({ bravo: ['a'], provider_d: ['b'] })
    );
    fs.writeFileSync(
      path.join(brandsDir, 'colors.json'),
      JSON.stringify({ bravo: '#000', provider_d: '#f00' })
    );

    process.env.PLACES_DATA_PUBLIC_DIR = tmp;
    expect(venuesBrandsBuildReady()).toBe(true);
    expect(resolvePlacesDataPublicDir()).toBe(tmp);
    expect(readPlacesDataBrandsIndex()).toEqual({ bravo: ['a'], provider_d: ['b'] });

    const items = venuesCatalogLockerItems();
    expect(items.some(i => i.key === 'platform.ref.brands')).toBe(true);
    expect(items.some(i => i.key === 'platform.ref.brands.colors')).toBe(true);
  });
});
