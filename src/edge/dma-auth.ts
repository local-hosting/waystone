/**
 * Globe CDN DMA path auth — paid market shapes under /markets/dma/**.
 * Public geo (county/state/zip) stays open; DMA requires identity JWT + one dma slug claim.
 */

import { SignJWT, jwtVerify } from 'jose';

export const GLOBE_CDN_DMA_PATH_RE = /^\/markets\/dma(\/|$)/;
export const GLOBE_CDN_DMA_MARKET_SLUG_RE = /^\/markets\/dma\/(?!index$)([a-z0-9][a-z0-9-]*)$/;

export function normalizeGlobeCdnAuthPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return trimmed || '/';
}

export function isGlobeCdnDmaProtectedPath(pathname: string): boolean {
  const normalized = normalizeGlobeCdnAuthPathname(pathname);
  if (normalized === '/markets/dma.json') return true;
  return GLOBE_CDN_DMA_PATH_RE.test(normalized);
}

export function normalizeGlobeCdnDmaSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

/** Slug for `/markets/dma/{slug}`; null for catalog/index paths. */
export function extractGlobeCdnDmaMarketSlug(pathname: string): string | null {
  const normalized = normalizeGlobeCdnAuthPathname(pathname);
  const match = GLOBE_CDN_DMA_MARKET_SLUG_RE.exec(normalized);
  return match?.[1] ? normalizeGlobeCdnDmaSlug(match[1]) : null;
}

export function resolveGlobeCdnJwtSecret(
  env: Record<string, string | undefined>
): string | undefined {
  const secret =
    env.GLOBE_CDN_JWT_SECRET?.trim() || env.JWT_SECRET?.trim() || undefined;
  return secret || undefined;
}

/** Enforce when secret is set; set GLOBE_CDN_DMA_AUTH=0 to disable (local static host). */
export function isGlobeCdnDmaAuthEnforced(
  env: Record<string, string | undefined>
): boolean {
  if (env.GLOBE_CDN_DMA_AUTH === '0') return false;
  return Boolean(resolveGlobeCdnJwtSecret(env));
}

export function extractBearerToken(
  authorizationHeader: string | null | undefined
): string | null {
  if (!authorizationHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  return match?.[1]?.trim() || null;
}

export async function verifyGlobeCdnIdentityJwt(
  token: string,
  secret: string,
  options?: { pathname?: string }
): Promise<{ ok: boolean; reason?: string }> {
  const raw = token.trim().replace(/^Bearer\s+/i, '');
  if (!raw) return { ok: false, reason: 'empty token' };

  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(raw, key, { algorithms: ['HS256'] });
    if (!payload.sub && !payload.iss) {
      return { ok: false, reason: 'missing subject' };
    }
    const dmaClaim =
      typeof payload.dma === 'string' ? normalizeGlobeCdnDmaSlug(payload.dma) : '';
    if (!dmaClaim) {
      return { ok: false, reason: 'missing dma claim' };
    }
    const requestedSlug = options?.pathname
      ? extractGlobeCdnDmaMarketSlug(options.pathname)
      : null;
    if (requestedSlug && requestedSlug !== dmaClaim) {
      return { ok: false, reason: 'dma claim mismatch' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'verify failed',
    };
  }
}

export async function mintGlobeCdnIdentityJwt(
  secret: string,
  claims: { sub: string; tenant?: string; dma: string }
): Promise<string> {
  const dma = normalizeGlobeCdnDmaSlug(claims.dma);
  if (!dma) throw new Error('dma claim required');

  const key = new TextEncoder().encode(secret);
  return new SignJWT({
    ...(claims.tenant ? { tenant: claims.tenant } : {}),
    scope: 'globe-cdn-dma',
    dma,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key);
}

export function globeCdnDmaUnauthorizedResponse(): Response {
  return new Response('Unauthorized', {
    status: 401,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'WWW-Authenticate': 'Bearer realm="globe-cdn-dma"',
    },
  });
}
