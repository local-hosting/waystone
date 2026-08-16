/**
 * Sync gateway URL for platform publish / push (Rally).
 * HTTP health discovery (localhost vs sound.sync.group) lives in gateway-discovery.ts.
 */

export const PLATFORM_DEFAULT_SYNC_GATEWAY = 'http://localhost:4000';
export const PLATFORM_FALLBACK_SYNC_GATEWAY = 'https://sound.sync.group';

export function normalizeGatewayUrl(url: string): string {
  const trimmed = url.trim().replace(/\/$/, '');
  try {
    const u = new URL(trimmed);
    if (u.hostname === '127.0.0.1') {
      u.hostname = 'localhost';
      return u.origin;
    }
    return u.origin;
  } catch {
    return trimmed;
  }
}

/** Explicit env / CLI only (no default). */
export function resolvePublishGatewayUrl(explicit?: string): string | undefined {
  const raw =
    explicit?.trim() ||
    process.env.PLATFORM_SYNC_GATEWAY_URL?.trim() ||
    process.env.TR_HOST_URL?.trim() ||
    process.env.TR_SYNC_GATEWAY_URL?.trim();
  return raw ? normalizeGatewayUrl(raw) : undefined;
}

/** Hosts probed when no explicit gateway URL is set. */
export function getPublishDiscoveryManualList(): string[] {
  const manual = new Set<string>();
  for (const u of [
    PLATFORM_DEFAULT_SYNC_GATEWAY,
    PLATFORM_FALLBACK_SYNC_GATEWAY,
    resolvePublishGatewayUrl(),
  ]) {
    if (u && u.trim().length > 0) {
      manual.add(normalizeGatewayUrl(u));
    }
  }
  const extra = process.env.TR_DISCOVERY?.trim();
  if (extra) {
    for (const part of extra.split(/[,;]/)) {
      const t = part.trim();
      if (t) manual.add(normalizeGatewayUrl(t));
    }
  }
  return [...manual];
}

/** Used when `--push` is set (sync fallback without discovery). */
export function resolvePublishGatewayUrlForPush(explicit?: string): string {
  return resolvePublishGatewayUrl(explicit) ?? PLATFORM_DEFAULT_SYNC_GATEWAY;
}
