import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  fetchGlobeCdnJson,
  resolveGlobeCdnRequestUrl,
} from '../../../../host/client/fetch.js';

describe('fieldwise-shapes client fetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolveGlobeCdnRequestUrl joins base and path', () => {
    expect(resolveGlobeCdnRequestUrl('/us/indexes/counties.json', 'https://mapto.link')).toBe(
      'https://mapto.link/us/indexes/counties.json'
    );
  });

  it('fetchGlobeCdnJson parses JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({ ok: true }),
      }))
    );
    const data = await fetchGlobeCdnJson<{ ok: boolean }>('/us/indexes/states.json', {
      baseUrl: 'https://mapto.link',
    });
    expect(data.ok).toBe(true);
  });
});
