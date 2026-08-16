/**
 * Sync gateway discovery for platform publish — HTTP health only (no SDK bootstrap).
 * Publish operator identity is resolved once in {@link withPublishSdk}.
 */

import { performHealthCheck } from '@trustbase/sdk';
import {
  PLATFORM_DEFAULT_SYNC_GATEWAY,
  getPublishDiscoveryManualList,
  resolvePublishGatewayUrl,
} from './gateway-url.js';

const DISCOVERY_TIMEOUT_MS = 5000;
const HEALTH_ENDPOINT = '/system/health';

/** GET `${url}/system/health` — same endpoint the SDK uses for gateway probes. */
export async function probeSyncGatewayHealth(url: string): Promise<boolean> {
  try {
    const result = await performHealthCheck(url, {
      timeout: DISCOVERY_TIMEOUT_MS,
      endpoint: HEALTH_ENDPOINT,
    });
    return result.isHealthy === true;
  } catch {
    return false;
  }
}

/** First healthy URL from the publish manual list (localhost, sound.sync.group, env). */
export async function probeFirstHealthyPublishGateway(): Promise<string | null> {
  for (const url of getPublishDiscoveryManualList()) {
    if (await probeSyncGatewayHealth(url)) {
      return url;
    }
  }
  return null;
}

/** @deprecated Use {@link probeFirstHealthyPublishGateway}. */
export async function probePublishGatewayFallback(): Promise<string | null> {
  return probeFirstHealthyPublishGateway();
}

/** @deprecated Use {@link resolvePublishGatewayUrlForPushAsync}. */
export async function discoverPublishGatewayUrl(explicit?: string): Promise<string | null> {
  const fromConfig = resolvePublishGatewayUrl(explicit);
  if (fromConfig) {
    return fromConfig;
  }
  return probeFirstHealthyPublishGateway();
}

export type ResolvedPublishGateway = {
  url: string;
  source: 'explicit' | 'probe' | 'default';
};

export async function resolvePublishGatewayUrlForPushAsync(
  explicit?: string
): Promise<ResolvedPublishGateway> {
  const fromConfig = resolvePublishGatewayUrl(explicit);
  if (fromConfig) {
    return { url: fromConfig, source: 'explicit' };
  }

  const probed = await probeFirstHealthyPublishGateway();
  if (probed) {
    return { url: probed, source: 'probe' };
  }

  return { url: PLATFORM_DEFAULT_SYNC_GATEWAY, source: 'default' };
}
