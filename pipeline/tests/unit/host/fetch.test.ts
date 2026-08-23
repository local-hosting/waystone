import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  fetchShapesCdnJson,
  resolveShapesCdnRequestUrl,
} from '../../../../host/client/fetch.js';

describe('fieldwise-shapes client fetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolveShapesCdnRequestUrl joins base and path', () => {
    expect(resolveShapesCdnRequestUrl('/us/indexes/counties.json', 'https://mapto.link')).toBe(
      'https://mapto.link/us/indexes/counties.json'
    );
  });

  it('fetchShapesCdnJson parses JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({ ok: true }),
      }))
    );
    const data = await fetchShapesCdnJson<{ ok: boolean }>('/us/indexes/states.json', {
      baseUrl: 'https://mapto.link',
    });
    expect(data.ok).toBe(true);
  });
});
