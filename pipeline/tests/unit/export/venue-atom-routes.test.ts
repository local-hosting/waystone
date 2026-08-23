import { describe, expect, it } from 'vitest';
import {
  isShapesCdnVenueH3AtomPath,
  resolveShapesCdnJsonVenueH3AtomPath,
  resolveShapesCdnVenueH3AtomPath,
} from '../../../../host/edge/index.js';

describe('globe dist venue h3 atom routes', () => {
  const canonical = '/us/venues/h3/850c5557';

  it('canonicalizes full and compact ids to the same on-disk path', () => {
    expect(resolveShapesCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff')).toBe(canonical);
    expect(resolveShapesCdnVenueH3AtomPath('/us/venues/h3/850c5557')).toBe(canonical);
    expect(isShapesCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff')).toBe(true);
    expect(isShapesCdnVenueH3AtomPath('/us/venues/h3/850c5557fffffff.json')).toBe(false);
  });

  it('maps .json suffixes to extensionless on-disk atoms (full or compact)', () => {
    expect(resolveShapesCdnJsonVenueH3AtomPath('/us/venues/h3/850c5557fffffff.json')).toBe(
      canonical
    );
    expect(resolveShapesCdnJsonVenueH3AtomPath('/us/venues/h3/850c5557.json')).toBe(canonical);
  });
});
