import { describe, expect, it } from 'vitest';
import {
  geotypeFromFeature,
  normalizeGeotypeSlug,
  partitionFeaturesByGeotype,
} from '@geokit/geotypes';

describe('venue geotype (package)', () => {
  it('prefers properties.geotype when set', () => {
    expect(
      geotypeFromFeature({
        properties: { geotype: 'Grocery Store' },
      })
    ).toBe('grocery_store');
  });

  it('partitions features into geotype buckets', () => {
    const buckets = partitionFeaturesByGeotype([
      { properties: { geotype: 'electronics_store', brand: 'bravo' } },
      { properties: { geotype: 'furniture_store', brand: 'ikea' } },
    ]);
    expect(buckets.get('electronics_store')).toHaveLength(1);
    expect(buckets.get('furniture_store')).toHaveLength(1);
  });

  it('normalizes display labels to slugs', () => {
    expect(normalizeGeotypeSlug('Electronics Store')).toBe('electronics_store');
  });
});
