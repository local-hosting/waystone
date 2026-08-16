import { describe, expect, it } from 'vitest';
import {
  isGlobeCdnVenueH3AtomPath,
  resolveGlobeCdnJsonVenueH3AtomPath,
  resolveGlobeCdnVenueH3AtomPath,
} from '@corio-platforms/globe-static/edge';

describe('globe cdn venue h3 atom routes', () => {
  const canonical = '/us/venues/h3/850c5557';

  it('canonicalizes full and compact ids to the same on-disk path', () => {
    expect(resolveGlobeCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff')).toBe(canonical);
    expect(resolveGlobeCdnVenueH3AtomPath('/us/venues/h3/850c5557')).toBe(canonical);
    expect(isGlobeCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff')).toBe(true);
    expect(isGlobeCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff.json')).toBe(false);
  });

  it('maps .json suffixes to extensionless on-disk atoms (full or compact)', () => {
    expect(resolveGlobeCdnJsonVenueH3AtomPath('/us/venues/h3/850c5557fffffff.json')).toBe(
      canonical
    );
    expect(resolveGlobeCdnJsonVenueH3AtomPath('/us/venues/h3/850c5557.json')).toBe(canonical);
  });
});
