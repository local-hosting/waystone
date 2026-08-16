/**
 * Align a platform locker with Rally before publish push.
 * Mirrors trustbase `examples/lib/cms-sync-heal.ts` for pipeline deliver.
 */

import type { DIDKeyString } from '@trustbase/core';
import {
  clearLedgerRollbackCheckpoint,
  resetLedgerVerifyFingerprintCache,
} from '@trustbase/ledger';
import type { Locker, TrustbaseSDK } from '@trustbase/sdk';
import { seedSuffixForPlatformName } from '../lockers/index.js';
import { operatorCanAppendPlatformLockerItems } from './platform-locker-ownership.js';
import { recreatePlatformLockerForActiveOperator } from './platform-locker.js';
import type { GatewayClient } from './push-gateway.js';
import { requireActiveOperator } from './sdk-session.js';
import { publishVerbose } from './publish-progress.js';

function isGatewayLockerMissing(error: string): boolean {
  const msg = error.toLowerCase();
  return (
    msg.includes('not found') ||
    msg.includes('locker with id') ||
    msg.includes('404')
  );
}

function isLedgerForkError(error: string): boolean {
  return /rollback|contiguous|seq must be contiguous/i.test(error);
}

/** Remote snapshot is unusable — skip pull and push a fresh local doc instead. */
function isCorruptGatewaySnapshot(error: string): boolean {
  const msg = error.toLowerCase();
  return (
    msg.includes('ledger projection') ||
    msg.includes('resolvable permissions') ||
    msg.includes('mirror-only acl')
  );
}

/** Drop stale verify/rollback caches and pull the gateway snapshot when it exists. */
export async function alignLockerFromGateway(
  client: GatewayClient,
  locker: Locker
): Promise<{ pulled: boolean; bytes?: number }> {
  clearLedgerRollbackCheckpoint(locker.did);
  resetLedgerVerifyFingerprintCache(locker);
  await client.replication.clearServerVersion(locker.did as DIDKeyString);

  const pull = await client.pull(locker);
  if (pull.success) {
    return { pulled: true, bytes: pull.bytes };
  }

  const err = String(pull.error ?? 'unknown');
  if (isGatewayLockerMissing(err) || isCorruptGatewaySnapshot(err)) {
    return { pulled: false };
  }

  throw new Error(`gateway pull failed for ${locker.did}: ${err}`);
}

/**
 * Align with Rally, then ensure the active local user can append items.
 * A gateway pull can import another operator's Genesis — recreate under activeUser when that happens.
 */
export async function preparePlatformLockerForGatewayPush(
  sdk: TrustbaseSDK,
  client: GatewayClient,
  locker: Locker,
  platformName: string
): Promise<Locker> {
  const operator = await requireActiveOperator(sdk);
  await alignLockerFromGateway(client, locker);
  if (operatorCanAppendPlatformLockerItems(locker, operator.did)) {
    return locker;
  }
  const seedSuffix = seedSuffixForPlatformName(platformName);
  if (!seedSuffix) {
    return locker;
  }
  if (publishVerbose()) {
    console.error(
      `[deliver] reclaim ${platformName} genesis for ${operator.did} (remote owner chain mismatch)`
    );
  }
  return recreatePlatformLockerForActiveOperator(sdk, { name: platformName, seedSuffix });
}

/** Push once; on ledger fork errors, re-align from gateway and retry snapshot push. */
export async function pushLockerWithGatewayHeal(
  client: GatewayClient,
  locker: Locker
): Promise<{ success: boolean; bytes?: number; error?: string }> {
  let result = await client.push(locker);
  if (result.success) {
    return result;
  }

  const err = String(result.error ?? '');
  if (!isLedgerForkError(err)) {
    return { success: false, error: err };
  }

  await alignLockerFromGateway(client, locker);
  result = await client.push(locker);
  return result.success ? result : { success: false, error: String(result.error ?? err) };
}
