import { describe, expect, it } from 'vitest';
import { assignPlaceSlugs, placeSlugBase } from '../../../host/export/place-slug.js';

describe('place-slug', () => {
  it('slugifies place names', () => {
    expect(placeSlugBase('Los Angeles', '44000')).toBe('los-angeles');
  });

  it('disambiguates duplicate names with placefp suffix', () => {
    const slugs = assignPlaceSlugs([
      { name: 'Springfield', placefp: '7000' },
      { name: 'Springfield', placefp: '7100' },
    ]);
    expect(slugs.get(0)).toBe('springfield-07000');
    expect(slugs.get(1)).toBe('springfield-07100');
  });

  it('keeps unique names without suffix', () => {
    const slugs = assignPlaceSlugs([{ name: 'Austin', placefp: '05000' }]);
    expect(slugs.get(0)).toBe('austin');
  });
});
