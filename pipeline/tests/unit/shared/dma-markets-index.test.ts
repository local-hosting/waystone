import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { GEO_PIPELINE_ROOT } from '../../../src/repo-paths.js';

function hasNielsenDmaIndex(): boolean {
  return fs.existsSync(path.join(GEO_PIPELINE_ROOT, 'adapters/nielsen/data/index.json'));
}
import { buildDmaMarketsIndex } from '../../../src/crosswalk/dma-markets-index.js';

describe('buildDmaMarketsIndex', () => {
  it.skipIf(!hasNielsenDmaIndex())('canonicalizes legacy slugs and preserves Nielsen rank', () => {
    const index = buildDmaMarketsIndex();
    const bySlug = new Map(index.items.map(item => [item.slug, item]));
    expect(bySlug.get('new-york')?.rank).toBe(1);
    expect(bySlug.get('great-falls')?.name).toContain('Great Falls');
    expect(bySlug.get('great-falls')?.rank).toBe(186);
    expect(index.count).toBe(index.items.length);
  });
});
