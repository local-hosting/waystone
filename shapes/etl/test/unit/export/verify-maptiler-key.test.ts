import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  WAYSTONE_SHAPES_MAPTILER_ALLOWLIST,
  verifyMaptilerAllowlist,
  verifyMaptilerKey,
} from '../../../core/deploy/verify-maptiler-key.js';
import { resolveMaptilerKey } from '../../../core/view/write-view-assets.js';

describe('verifyMaptilerKey', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects empty keys', async () => {
    await expect(verifyMaptilerKey('')).resolves.toEqual({
      ok: false,
      verified: false,
      error: 'missing key',
    });
  });

  it('accepts keys MapTiler validates', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 200 }))
    );

    await expect(verifyMaptilerKey('good-key')).resolves.toEqual({
      ok: true,
      verified: true,
      status: 200,
    });
  });

  it('soft-passes referrer-restricted keys without Referer (403)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('forbidden', { status: 403 }))
    );

    const result = await verifyMaptilerKey('browser-key');
    expect(result.ok).toBe(true);
    expect(result.verified).toBe(false);
    expect(result.status).toBe(403);
    expect(result.warning).toMatch(/403/);
  });

  it('fails referrer-restricted keys when Referer is set but not allowlisted', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('forbidden', { status: 403 }))
    );

    const result = await verifyMaptilerKey('browser-key', {
      referer: 'https://shapes.example/',
      dashboardOrigin: 'shapes.example',
    });
    expect(result.ok).toBe(false);
    expect(result.verified).toBe(false);
    expect(result.status).toBe(403);
    expect(result.referer).toBe('https://shapes.example/');
    expect(result.error).toMatch(/shapes\.example/);
  });

  it('accepts referrer-restricted keys when Referer matches allowlist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const referer = (init?.headers as Record<string, string> | undefined)?.Referer;
        if (referer?.includes('shapes.example')) {
          return new Response('{}', { status: 200 });
        }
        return new Response('forbidden', { status: 403 });
      })
    );

    const result = await verifyMaptilerKey('browser-key', {
      referer: 'https://shapes.example/',
    });
    expect(result.ok).toBe(true);
    expect(result.verified).toBe(true);
    expect(result.status).toBe(200);
  });

  it('fails clearly invalid server responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('unauthorized', { status: 401 }))
    );

    await expect(verifyMaptilerKey('bad-key')).resolves.toEqual({
      ok: false,
      verified: false,
      status: 401,
      error: 'HTTP 401',
    });
  });

  it('checks the resolved Waystone key against MapTiler when network is available', async () => {
    const key = resolveMaptilerKey();
    if (!key) return;

    const result = await verifyMaptilerKey(key);
    expect(result.ok, result.error ?? result.warning).toBe(true);
  });
});

describe('verifyMaptilerAllowlist', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes when production Referer succeeds even if bare server check is 403', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const referer = (init?.headers as Record<string, string> | undefined)?.Referer;
        if (!referer) return new Response('forbidden', { status: 403 });
        if (referer.includes('shapes.example') || referer.includes('vercel.app')) {
          return new Response('{}', { status: 200 });
        }
        return new Response('forbidden', { status: 403 });
      })
    );

    const check = await verifyMaptilerAllowlist('browser-key');
    expect(check.ok).toBe(true);
    expect(check.server.verified).toBe(false);
    expect(check.allowlist.some((entry) => entry.host === 'shapes.example' && entry.verified)).toBe(
      true
    );
  });

  it('verifies preview deployments via a concrete vercel.app host', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const referer = (init?.headers as Record<string, string> | undefined)?.Referer;
        if (referer?.includes('vercel.app')) return new Response('{}', { status: 200 });
        return new Response('forbidden', { status: 403 });
      })
    );

    const check = await verifyMaptilerAllowlist('browser-key');
    expect(check.allowlist.some((entry) => entry.host === '*.vercel.app' && entry.verified)).toBe(
      true
    );
  });
});
