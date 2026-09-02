import { describe, expect, it } from 'vitest';
import { completeH3ToDmaMap } from '../../../layers/county/h3-to-dma-enrich.js';

describe('completeH3ToDmaMap', () => {
  it('fills missing cells from neighbor DMA', () => {
    const h3R5ToZips = {
      '854cc50bfffffff': ['01009'],
      '854cc55bfffffff': ['02108'],
    };
    const h3ToDma = {
      '854cc50bfffffff': 'philadelphia',
    };
    const result = completeH3ToDmaMap({
      h3R5ToZips,
      h3ToDma,
      countiesPath: '/nonexistent/counties.json',
      countyToDma: {},
    });
    expect(result['854cc50b']).toBe('philadelphia');
    expect(result['854cc55b']).toBe('philadelphia');
  });
});
