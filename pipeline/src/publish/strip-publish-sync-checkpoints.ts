/**
 * Doppler publish delivers to Rally but is not an ongoing sync consumer.
 * Trustbase replication still writes `<slug>.<peer>.sync` cursors — strip them after push.
 */

import { existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import {
  clearLockerPeerCheckpointsForDidSync,
  lockerShardSlugFromDid,
  resolveConfiguredStorageRoot,
  resolveIdentityScopedAppSliceDir,
} from '@trustbase/core';
import { readActiveUserAlias, readActiveUserDid } from '@trustbase/core/storage';
import {
  resolveDopplerTrustbaseEnvSlug,
  resolveDopplerTrustbaseNamespace,
} from '@doppler-group/globe-shapes-build/tenant';
import { ensureTrustbaseDataHome } from './data-home.js';

export function resolvePublishUserLockerSliceRoot(): string {
  const root = ensureTrustbaseDataHome();
  const alias = readActiveUserAlias()?.trim();
  if (!alias) {
    throw new Error('No activeUser in config.yml for publish sync cleanup');
  }
  const did = readActiveUserDid()?.trim();
  return resolveIdentityScopedAppSliceDir(resolveConfiguredStorageRoot(root), {
    namespace: resolveDopplerTrustbaseNamespace(),
    env: resolveDopplerTrustbaseEnvSlug(),
    identityScope: alias,
    ...(did?.startsWith('did:') ? { identityDid: did } : {}),
  });
}

export function removePublishSyncCheckpointsForLocker(
  sliceRoot: string,
  lockerDid: string,
): number {
  if (!existsSync(sliceRoot)) {
    return 0;
  }
  const slug = lockerShardSlugFromDid(lockerDid);
  let removed = 0;
  for (const name of readdirSync(sliceRoot)) {
    if (!name.startsWith(`${slug}.`) || !name.endsWith('.sync')) {
      continue;
    }
    try {
      unlinkSync(join(sliceRoot, name));
      removed += 1;
    } catch {
      /* ignore */
    }
  }
  removed += clearLockerPeerCheckpointsForDidSync(sliceRoot, lockerDid);
  return removed;
}

/** Remove legacy `*.sync` files and manifest `peers` cursors after publish push. */
export function stripAllPublishSyncCheckpoints(sliceRoot?: string): number {
  const root = sliceRoot ?? resolvePublishUserLockerSliceRoot();
  if (!existsSync(root)) {
    return 0;
  }
  let removed = 0;
  for (const name of readdirSync(root)) {
    if (!name.endsWith('.sync')) {
      continue;
    }
    try {
      unlinkSync(join(root, name));
      removed += 1;
    } catch {
      /* ignore */
    }
  }
  return removed;
}
