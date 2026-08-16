import { describe, expect, it } from 'vitest';
import { buildH3ToDmaMap, resolveDmaSlugFromH3 } from '../../../host/georef/h3-dma-index.js';

describe('h3-dma-index', () => {
  it('builds compact cell → dma map', () => {
    const map = buildH3ToDmaMap({ louisville: ['85283477fffffff'], 'new-york': ['abc'] });
    expect(map['85283477']).toBe('louisville');
    expect(map.abc).toBe('new-york');
  });

  it('resolveDmaSlugFromH3 prefers h3ToDma with compact lookup', () => {
    expect(
      resolveDmaSlugFromH3('85283477fffffff', { '85283477': 'louisville' })
    ).toBe('louisville');
  });
});
