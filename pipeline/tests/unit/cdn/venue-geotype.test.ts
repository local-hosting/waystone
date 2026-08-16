import { describe, expect, it } from 'vitest';
import {
  BRAND_GEOTYPE_DEFAULTS,
  geotypeForBrand,
  geotypeFromFeature,
  normalizeGeotypeSlug,
  partitionFeaturesByGeotype,
} from '@corio-platforms/geotypes';

describe('venue geotype (package)', () => {
  it('maps carrier brands to electronics_store', () => {
    expect(geotypeForBrand('retail')).toBe('electronics_store');
    expect(geotypeForBrand('att')).toBe('electronics_store');
  });

  it('maps ikea to furniture_store', () => {
    expect(geotypeForBrand('ikea')).toBe('furniture_store');
  });

  it('prefers properties.geotype when set', () => {
    expect(
      geotypeFromFeature(
        { properties: { geotype: 'Grocery Store' } },
        'retail'
      )
    ).toBe('grocery_store');
  });

  it('partitions features into geotype buckets', () => {
    const buckets = partitionFeaturesByGeotype(
      [
        { type: 'Feature', properties: { geotype: 'furniture_store' } },
        { type: 'Feature', properties: {} },
      ],
      'ikea'
    );
    expect([...buckets.keys()]).toEqual(['furniture_store']);
    expect(buckets.get('furniture_store')).toHaveLength(2);
  });

  it('exports stable brand defaults table', () => {
    expect(BRAND_GEOTYPE_DEFAULTS.retail).toBe('electronics_store');
    expect(normalizeGeotypeSlug('Electronics Store')).toBe('electronics_store');
  });
});
