import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  clearPublishedCellLayerIdsCache,
  fetchShapesCdnJson,
  resolveShapesCdnRequestUrl,
} from '../../../../host/client/fetch.js';

describe('fieldwise-shapes client fetch', () => {
  beforeEach(() => {
    clearPublishedCellLayerIdsCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolveShapesCdnRequestUrl joins base and path', () => {
    expect(resolveShapesCdnRequestUrl('/us/indexes/counties.json', 'https://mapto.link')).toBe(
      'https://mapto.link/us/indexes/counties.json'
    );
  });

  it('fetchShapesCdnJson parses JSON', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: { get: (name: string) => (name === 'content-type' ? 'application/json' : null) },
      text: async () => JSON.stringify({ ok: true }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchShapesCdnJson<{ ok: boolean }>('/us/indexes/states.json', {
      baseUrl: 'https://mapto.link',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(data?.ok).toBe(true);
  });
});
