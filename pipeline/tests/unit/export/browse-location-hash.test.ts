import { describe, expect, it } from 'vitest';
import {
  formatLocationHash,
  mergeBrowseHrefHash,
  parseBrowseTrailFromHash,
  parseLocationHash,
} from '../../../src/export/view/browse-location-hash.js';

describe('browse-location-hash', () => {
  it('round-trips browse trail in hash', () => {
    const trail = ['/', '/country', '/country/us', '/country/us/dma'];
    const hash = formatLocationHash({ map: 'map=7.12/43/-73', browse: trail });
    expect(hash).toContain('browse=');
    expect(parseLocationHash(hash).browse).toEqual(trail);
    expect(parseLocationHash(hash).map).toBe('map=7.12/43/-73');
  });

  it('merges map and browse into href', () => {
    const href = mergeBrowseHrefHash('/country/us/dma/austin', '#map=7/43/-73;browse=%2F%2C%2Fcountry%2C%2Fcountry%2Fus%2C%2Fcountry%2Fus%2Fmarket%2Fdma');
    expect(href).toContain('/country/us/dma/austin');
    expect(href).toContain('map=7/43/-73');
    expect(href).toContain('browse=');
  });

  it('parses legacy map-only hash', () => {
    expect(parseBrowseTrailFromHash('#map=8/38.5/-98.2')).toBeNull();
  });
});
