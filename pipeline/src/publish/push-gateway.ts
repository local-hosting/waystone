/**
 * Push platform lockers to a Trustbase sync gateway (Rally).
 */

import type { DIDKeyString, SecureResourceIdentity } from '@trustbase/core';
import { DIDJWTUtils, HostIdentity } from '@trustbase/core';
import type { Locker, TrustbaseSDK } from '@trustbase/sdk';
import { seedSuffixForPlatformName } from '../lockers/index.js';
import { identityFromPlatformSeed } from './platform-locker.js';
import { pushLockerWithGatewayHeal } from './sync-gateway-heal.js';
import { requireActiveOperator } from './sdk-session.js';

export async function resolveSigningIdentityForGateway(
  sdk: TrustbaseSDK,
  options?: {
    locker?: Locker;
    lockerIdentity?: SecureResourceIdentity;
    platformName?: string;
  }
): Promise<SecureResourceIdentity | undefined> {
  if (options?.lockerIdentity) {
    return options.lockerIdentity;
  }
  const locker = options?.locker;
  if (!locker) {
    return undefined;
  }
  try {
    const lockers = await sdk.lockers();
    const secure = lockers.getSecureIdentity?.(locker.did) as SecureResourceIdentity | undefined;
    if (secure && typeof secure.sign === 'function') {
      return secure;
    }
  } catch {
    /* fall through to deterministic platform seed */
  }
  const seedSuffix =
    options?.platformName !== undefined
      ? seedSuffixForPlatformName(options.platformName)
      : seedSuffixForPlatformName(locker.name ?? '');
  if (!seedSuffix) {
    return undefined;
  }
  return identityFromPlatformSeed(seedSuffix);
}

/** Georef catalog push can exceed the SDK default 1h JWT TTL. */
const PUBLISH_JWT_EXPIRES =
  process.env.PLATFORM_PUBLISH_JWT_EXPIRES?.trim() || '24h';

type RemoteModule = Awaited<ReturnType<TrustbaseSDK['peers']>>;

async function resolveHostIdentity(
  remote: RemoteModule,
  gatewayUrl: string
): Promise<HostIdentity> {
  const health = await remote.checkHealth(gatewayUrl, { timeout: 5000 });
  if (!health.isHealthy) {
    throw new Error(`Server unhealthy or unreachable: ${gatewayUrl}`);
  }
  let serverDid: string | undefined =
    health.host?.identity?.did ?? health.host?.did;
  if (!serverDid) {
    const info = await remote.checkHealth(gatewayUrl, {
      endpoint: '/system/info',
      timeout: 5000,
    });
    serverDid = info.host?.identity?.did ?? info.host?.did;
  }
  if (!serverDid || serverDid === 'unknown') {
    throw new Error(`Could not resolve server DID for ${gatewayUrl}`);
  }
  return HostIdentity.createFromURL(serverDid as DIDKeyString, gatewayUrl);
}

export type PushResult = {
  name: string;
  success: boolean;
  bytes?: number;
  error?: string;
};

export type GatewayClient = Awaited<
  ReturnType<Awaited<ReturnType<TrustbaseSDK['peers']>>['connectTo']>
>;

export async function connectGateway(
  sdk: TrustbaseSDK,
  gatewayUrl: string,
  options?: {
    /** Include owner claim in the initial JWT (recommended for first push of a locker). */
    locker?: Locker;
    /** Ledger name for platform seed lookup when the locker shell is not a signing resource. */
    platformName?: string;
    /** Prefer over derived signing identity when already resolved. */
    lockerIdentity?: SecureResourceIdentity;
  }
): Promise<GatewayClient> {
  const user = await requireActiveOperator(sdk);
  const peers = await sdk.peers();
  const hostIdentity = await resolveHostIdentity(peers, gatewayUrl);
  const identity = await resolveSigningIdentityForGateway(sdk, options);

  const jwt = await peers.generateJwtForHost(hostIdentity, {
    actor: user,
    expiresIn: PUBLISH_JWT_EXPIRES,
    ...(identity
      ? {
          lockerIdentities: new Map([
            [identity.did, { identity, role: 'owner' as const }],
          ]),
        }
      : {}),
  });

  const localJwt = await DIDJWTUtils.verifyJWTWithDID(jwt);
  if (!localJwt.valid) {
    throw new Error(
      `JWT failed local signature verification before connecting (${localJwt.error ?? 'unknown'}).`
    );
  }

  const lockerIdentitiesForRefresh = identity
    ? new Map([[identity.did, { identity, role: 'owner' as const }]])
    : undefined;
  const peer = peers.connect(jwt, user, hostIdentity, 'websocket', lockerIdentitiesForRefresh);
  try {
    await peer.connect();
    await peer.authenticate();
    return peer;
  } catch (error: unknown) {
    try {
      peer.cleanup();
    } catch {
      /* ignore */
    }
    throw error;
  }
}

export async function pushLockerToGateway(
  client: GatewayClient,
  locker: Locker,
  options: { name: string; claimIfNeeded: boolean; signingIdentity?: SecureResourceIdentity }
): Promise<PushResult> {
  const identity = options.signingIdentity ?? (locker.identity as SecureResourceIdentity);
  try {
    if (options.claimIfNeeded) {
      try {
        await client.addLockerClaim(identity, 'owner');
      } catch {
        /* claim may already be in JWT from connectGateway({ locker }) */
      }
    }
    const result = await pushLockerWithGatewayHeal(client, locker);
    return {
      name: options.name,
      success: result.success,
      bytes: result.bytes,
      error: result.error,
    };
  } catch (error: unknown) {
    return {
      name: options.name,
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function pushLockersWithConcurrency(
  client: Awaited<ReturnType<typeof connectGateway>>,
  entries: { locker: Locker; name: string }[],
  options: { concurrency: number; claimIfNeeded: boolean }
): Promise<PushResult[]> {
  const results: PushResult[] = [];
  const queue = [...entries];

  async function worker(): Promise<void> {
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) return;
      results.push(
        await pushLockerToGateway(client, next.locker, {
          name: next.name,
          claimIfNeeded: options.claimIfNeeded,
        })
      );
    }
  }

  const workers = Array.from({ length: Math.min(options.concurrency, entries.length) }, () =>
    worker()
  );
  await Promise.all(workers);
  return results;
}
