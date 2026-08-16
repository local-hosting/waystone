import { describe, expect, it } from 'vitest';
import { buildDmaMarketsIndex } from '../../../host/georef/dma-markets-index.js';

describe('buildDmaMarketsIndex', () => {
  it('canonicalizes legacy slugs and preserves Nielsen rank', () => {
    const index = buildDmaMarketsIndex();
    const bySlug = new Map(index.items.map(item => [item.slug, item]));
    expect(bySlug.get('new-york')?.rank).toBe(1);
    expect(bySlug.get('great-falls')?.name).toContain('Great Falls');
    expect(bySlug.get('great-falls')?.rank).toBe(186);
    expect(index.count).toBe(index.items.length);
  });
});
