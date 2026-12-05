import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  clearPublishedCellLayerIdsCache,
  fetchShapesCdn,
  fetchShapesCdnJson,
  resolveShapesCdnRequestUrl,
} from '../../../../app/core/fetch.js';

describe('waystone-shapes client fetch', () => {
  beforeEach(() => {
    clearPublishedCellLayerIdsCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolveShapesCdnRequestUrl joins base and path', () => {
    expect(resolveShapesCdnRequestUrl('/us/indexes/counties.json', 'https://shapes.example')).toBe(
      'https://shapes.example/us/indexes/counties.json'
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
      baseUrl: 'https://shapes.example',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(data?.ok).toBe(true);
  });

  it('fetchShapesCdn returns the raw response for status inspection', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: (name: string) => (name === 'content-type' ? 'application/json' : 'MISSING') },
      text: async () => JSON.stringify({ ok: true }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await fetchShapesCdn('/us/indexes/states.json', {
      baseUrl: 'https://shapes.example',
      init: { method: 'GET' },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json');
  });
});
