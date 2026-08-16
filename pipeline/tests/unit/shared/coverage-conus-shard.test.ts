import { describe, expect, it } from 'vitest';
import { buildH3ToDmaMap } from '../../../host/georef/h3-dma-index.js';

describe('coverage-conus shard prerequisites', () => {
  it('shares dma cell index with demographics marketCells', () => {
    const map = buildH3ToDmaMap({ louisville: ['85283477fffffff'] });
    expect(map['85283477']).toBe('louisville');
  });
});
