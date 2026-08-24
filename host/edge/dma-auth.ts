/**
 * Globe CDN DMA path auth — paid market shapes under /country/us/dma/**.
 * Public geo (county/state/zip) stays open; DMA requires identity JWT with dma: true.
 * Package entitlements on account locker control whether user has DMA access.
 */

import { SignJWT, jwtVerify } from 'jose';
import {
  FW_SHAPES_LEGACY_DMA_MARKET_SLUG_RE,
  FW_SHAPES_LEGACY_MARKETS_DMA_PATH_RE,
  isShapesCdnLegacyCompatEnabled,
} from './legacy-compat.js';

export const FW_SHAPES_DMA_PATH_RE = /^\/country\/us\/dma(\/|$)/;
export const FW_SHAPES_DMA_MARKET_SLUG_RE = /^\/country\/us\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/;

export function normalizeShapesCdnAuthPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return trimmed || '/';
}

export function isShapesCdnDmaProtectedPath(
  pathname: string,
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): boolean {
  const normalized = normalizeShapesCdnAuthPathname(pathname);
  if (normalized === '/country/us/dma.json') return true;
  if (FW_SHAPES_DMA_PATH_RE.test(normalized)) return true;
  if (isShapesCdnLegacyCompatEnabled(env)) {
    if (normalized === '/markets/dma.json') return true;
    return FW_SHAPES_LEGACY_MARKETS_DMA_PATH_RE.test(normalized);
  }
  return false;
}

export function normalizeShapesCdnDmaSlug(slug: string): string {
  if (typeof slug !== 'string') {
    throw new TypeError(`Expected string slug, got ${typeof slug}`);
  }
  return slug.trim().toLowerCase();
}

/** Slug for `/country/us/dma/{slug}`; null for catalog/index paths. */
export function extractShapesCdnDmaMarketSlug(pathname: string): string | null {
  const normalized = normalizeShapesCdnAuthPathname(pathname);
  const withoutJson = normalized.endsWith('.json')
    ? normalized.slice(0, -'.json'.length)
    : normalized;
  const match = FW_SHAPES_DMA_MARKET_SLUG_RE.exec(withoutJson);
  if (match?.[1]) return normalizeShapesCdnDmaSlug(match[1]);
  if (isShapesCdnLegacyCompatEnabled()) {
    const legacyMatch = FW_SHAPES_LEGACY_DMA_MARKET_SLUG_RE.exec(withoutJson);
    if (legacyMatch?.[1]) return normalizeShapesCdnDmaSlug(legacyMatch[1]);
  }
  return null;
}

export function resolveShapesCdnJwtSecret(
  env: Record<string, string | undefined>
): string | undefined {
  const secret =
    env.FW_SHAPES_JWT_SECRET?.trim() || env.JWT_SECRET?.trim() || undefined;
  return secret || undefined;
}

/** Enforce when secret is set; set FW_SHAPES_DMA_AUTH=0 to disable (local static host). */
export function isShapesCdnDmaAuthEnforced(
  env: Record<string, string | undefined>
): boolean {
  if (env.FW_SHAPES_DMA_AUTH === '0') return false;
  return Boolean(resolveShapesCdnJwtSecret(env));
}

export function extractBearerToken(
  authorizationHeader: string | null | undefined
): string | null {
  if (!authorizationHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  return match?.[1]?.trim() || null;
}

export async function verifyShapesCdnIdentityJwt(
  token: string,
  secret: string,
  _options?: { pathname?: string }
): Promise<{ ok: boolean; reason?: string }> {
  const raw = token.trim().replace(/^Bearer\s+/i, '');
  if (!raw) return { ok: false, reason: 'empty token' };

  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(raw, key, { algorithms: ['HS256'] });
    if (!payload.sub && !payload.iss) {
      return { ok: false, reason: 'missing subject' };
    }
    // Simple boolean: has DMA access or not
    if (payload.dma !== true) {
      return { ok: false, reason: 'no dma access' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'verify failed',
    };
  }
}

export async function mintShapesCdnIdentityJwt(
  secret: string,
  claims: { sub: string; tenant?: string }
): Promise<string> {
  const key = new TextEncoder().encode(secret);
  const payload: Record<string, unknown> = {
    scope: 'globe-cdn-dma',
    dma: true, // Simple: has DMA access
  };
  
  if (claims.tenant) {
    payload.tenant = claims.tenant;
  }

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key);
}


export const FW_SHAPES_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
};

/** Browser CORS preflight — must succeed before Authorization-bearing GET. */
export function shapesCdnPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: FW_SHAPES_CORS_HEADERS,
  });
}

export function shapesCdnDmaUnauthorizedResponse(): Response {
  return new Response('Unauthorized', {
    status: 401,
    headers: {
      ...FW_SHAPES_CORS_HEADERS,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'WWW-Authenticate': 'Bearer realm="globe-cdn-dma"',
    },
  });
}
