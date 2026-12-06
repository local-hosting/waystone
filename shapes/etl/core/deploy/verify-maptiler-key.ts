/**
 * Verify a MapTiler API key with a minimal style.json request.
 *
 * Browser-restricted keys often return 403 from server-side checks but still
 * work in the waystone map preview when the Referer matches the allowlist.
 */

export type MaptilerKeyVerifyOptions = {
  /** Simulate browser requests from a globe CDN host (MapTiler referrer allowlist). */
  referer?: string;
  /** MapTiler dashboard origin label for clearer 403 guidance. */
  dashboardOrigin?: string;
};

export type MaptilerKeyVerification = {
  /** Safe to embed in build/_view/config.json and continue export. */
  ok: boolean;
  /** MapTiler accepted the key on this request. */
  verified: boolean;
  status?: number;
  referer?: string;
  warning?: string;
  error?: string;
};

export type MaptilerAllowlistHost = {
  /** Browser Referer used for the live probe. */
  referer: string;
  /** Value to enter in MapTiler → Allowed HTTP origins (no scheme). */
  dashboardOrigin: string;
};

/** Production + preview hosts that should appear on the MapTiler key allowlist. */
export const WAYSTONE_SHAPES_MAPTILER_ALLOWLIST: readonly MaptilerAllowlistHost[] = [
  { referer: 'https://shapes.example/', dashboardOrigin: 'shapes.example' },
  { referer: 'https://shapes-cdn.vercel.app/', dashboardOrigin: '*.vercel.app' },
] as const;

/** Dashboard copy for CLI errors (MapTiler rejects https:// in origin rules). */
export function maptilerDashboardOrigins(
  hosts: readonly MaptilerAllowlistHost[] = WAYSTONE_SHAPES_MAPTILER_ALLOWLIST
): string[] {
  return hosts.map((host) => host.dashboardOrigin);
}

const MAPTILER_STYLE_URL = 'https://api.maptiler.com/maps/streets-v2/style.json';

export async function verifyMaptilerKey(
  key: string,
  options: MaptilerKeyVerifyOptions = {}
): Promise<MaptilerKeyVerification> {
  if (!key.trim()) {
    return { ok: false, verified: false, error: 'missing key' };
  }

  const referer = options.referer?.trim();
  const url = `${MAPTILER_STYLE_URL}?key=${encodeURIComponent(key)}`;
  const headers: Record<string, string> = {};
  if (referer) headers.Referer = referer;

  try {
    const response = await fetch(url, { method: 'GET', headers });
    const base: MaptilerKeyVerification = { ok: false, verified: false, ...(referer ? { referer } : {}) };

    if (response.ok) {
      return { ...base, ok: true, verified: true, status: response.status };
    }

    if (response.status === 403) {
      const dashboardOrigin = options.dashboardOrigin?.trim();
      const warning = referer
        ? dashboardOrigin
          ? `MapTiler returned 403 for Referer ${referer} — add ${dashboardOrigin} to Allowed HTTP origins (no https://)`
          : `MapTiler returned 403 for Referer ${referer} — add the host to Allowed HTTP origins (no https://)`
        : 'MapTiler returned 403 (often referrer-restricted — retry with --referer or check allowlist)';
      return {
        ...base,
        ok: referer ? false : true,
        verified: false,
        status: 403,
        warning,
        error: referer ? warning : undefined,
      };
    }

    return {
      ...base,
      ok: false,
      verified: false,
      status: response.status,
      error: `HTTP ${response.status}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ...(referer ? { referer } : {}),
      ok: true,
      verified: false,
      warning: `offline — could not reach MapTiler (${message})`,
    };
  }
}

export type MaptilerAllowlistCheck = {
  keyPresent: boolean;
  server: MaptilerKeyVerification;
  allowlist: Array<MaptilerKeyVerification & { host: string }>;
  /** Every allowlist host returned 200. */
  ok: boolean;
};

/** Check the resolved key server-side and against globe CDN referrer allowlist hosts. */
export async function verifyMaptilerAllowlist(
  key: string,
  hosts: readonly MaptilerAllowlistHost[] = WAYSTONE_SHAPES_MAPTILER_ALLOWLIST
): Promise<MaptilerAllowlistCheck> {
  const keyPresent = key.trim().length > 0;
  const server = await verifyMaptilerKey(key);

  const allowlist: MaptilerAllowlistCheck['allowlist'] = [];

  for (const host of hosts) {
    const result = await verifyMaptilerKey(key, {
      referer: host.referer,
      dashboardOrigin: host.dashboardOrigin,
    });
    allowlist.push({ host: host.dashboardOrigin, ...result });
  }

  const ok =
    keyPresent &&
    server.ok &&
    (server.verified || allowlist.some((entry) => entry.verified)) &&
    allowlist.every((entry) => entry.ok);

  return { keyPresent, server, allowlist, ok };
}
