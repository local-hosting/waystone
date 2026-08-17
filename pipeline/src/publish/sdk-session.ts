/**
 * Trustbase SDK session for publish — storage from `TRUSTBASE_DATA_HOME` + active user in config.yml.
 */

import type { SecureUserIdentity } from '@trustbase/core';
import { TrustbaseSDK, type TrustbaseSDKConfig, resolveActiveUser, resolveUserFromEnv } from '@trustbase/sdk';
import { readActiveUserAlias, readActiveUserDid } from '@trustbase/core/storage';
import {
  buildCorioTrustbaseManagers,
  resolveDopplerTrustbaseNamespace,
  resolveDopplerTrustbaseSdkEnvironment,
} from '@doppler-group/globe-shapes-build/tenant';
import { ensureTrustbaseDataHome } from './data-home.js';
import { publishVerbose } from './publish-progress.js';

export class PublishUserRequiredError extends Error {
  constructor(message = 'No activeUser in config.yml. Run: trustbase user use <alias>') {
    super(message);
    this.name = 'PublishUserRequiredError';
  }
}

function requireActiveUserAlias(): string {
  const alias = readActiveUserAlias()?.trim();
  if (!alias) {
    throw new PublishUserRequiredError();
  }
  return alias;
}

export function resolvePublishSdkConfig(): Partial<TrustbaseSDKConfig> {
  const root = ensureTrustbaseDataHome();
  const seedScope = process.env.TR_USER_SEED?.trim();
  const alias = seedScope ? 'platform-publish' : requireActiveUserAlias();
  const did = seedScope ? undefined : readActiveUserDid()?.trim();
  const storage: NonNullable<TrustbaseSDKConfig['storage']> = {
    root,
    type: 'auto',
    userScope: alias,
    ...(did?.startsWith('did:') ? { userDid: did } : {}),
  };
  const keychainStorageType = seedScope ? ('memory' as const) : ('os-keychain' as const);

  return {
    namespace: resolveDopplerTrustbaseNamespace(),
    environment: resolveDopplerTrustbaseSdkEnvironment(),
    storage,
    managers: buildCorioTrustbaseManagers(root, alias, { keychainStorageType }),
    remote: process.env.TR_HOST_URL?.trim()
      ? { defaultUrl: process.env.TR_HOST_URL.trim() }
      : undefined,
    ...(publishVerbose()
      ? {}
      : {
          events: { include: [], exclude: ['*'] },
          logging: { level: 'warn' as const },
        }),
  };
}

export async function requireActiveOperator(sdk: TrustbaseSDK): Promise<SecureUserIdentity> {
  const alias = readActiveUserAlias()?.trim() ?? 'unknown';
  const result = await resolveActiveUser(sdk);
  if (result.user) {
    const operatorAlias = (result.user as { alias?: string }).alias?.trim();
    if (
      !process.env.TR_USER_SEED?.trim() &&
      operatorAlias &&
      alias !== 'unknown' &&
      operatorAlias !== alias
    ) {
      throw new PublishUserRequiredError(
        `config.yml activeUser is "${alias}" but loaded identity alias is "${operatorAlias}". Run: trustbase user use ${alias}`
      );
    }
    return result.user;
  }
  throw new PublishUserRequiredError(
    result.orphanStorage
      ? `activeUser "${alias}" has stored keys but credentials are not loaded. Set TR_USER_SEED or run: trustbase user use ${alias}`
      : `No activeUser in config.yml. Run: trustbase user use <alias>`
  );
}

export type PublishSdkSession = {
  sdk: TrustbaseSDK;
  operator: SecureUserIdentity;
};

export async function withPublishSdk<T>(
  fn: (session: PublishSdkSession) => Promise<T>
): Promise<T> {
  const sdk = new TrustbaseSDK(resolvePublishSdkConfig());
  const seed = process.env.TR_USER_SEED?.trim();
  let operator: SecureUserIdentity;
  if (seed) {
    const seedUser = await resolveUserFromEnv();
    if (!seedUser) {
      throw new PublishUserRequiredError('TR_USER_SEED is set but could not resolve a user identity');
    }
    await sdk.setup();
    operator = await sdk.login(seedUser);
    await sdk.setup(['lockers', 'peers']);
  } else {
    await sdk.setup(['lockers', 'peers']);
    operator = await requireActiveOperator(sdk);
  }
  try {
    return await fn({ sdk, operator });
  } finally {
    await sdk.teardown();
  }
}
