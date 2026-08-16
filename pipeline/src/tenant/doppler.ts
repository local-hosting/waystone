/**
 * Doppler platform tenant slice — `TR_NAMESPACE=doppler`, platform publisher DID, SDK manager preset.
 * Uses `@trustbase/core` env/namespace primitives; not a second Trustbase stack.
 *
 * @see trustbase/docs/getting-started.md (Environment matrix)
 */

import {
  DEFAULT_KV_STORAGE_ROOT,
  resolveTrustbaseSdkEnvironment,
  normalizeTrustbaseEnvSlug,
  type TrustbaseSdkEnvironment,
} from '@trustbase/core';

export const DOPPLER_TRUSTBASE_NAMESPACE = 'doppler';

/** IndexedDB database name (`idb://trustbase/{env}.{namespace}`). Not the namespace segment. */
export const DOPPLER_TRUSTBASE_IDB_ROOT = DEFAULT_KV_STORAGE_ROOT;

export const DOPPLER_TEST_TENANT_SLUG = 'test-tenant';

/** Trustbase user alias for platform locker publish + registry namespace. */
export const DOPPLER_PLATFORM_TRUSTBASE_ALIAS = 'upbeat-leather-sealion';

/** Stable platform publisher DID (`~/.trustbase/config.yml` → users.upbeat-leather-sealion). */
export const DOPPLER_PLATFORM_REGISTRY_DID =
  'did:user:z7r8oqbLWmrMJJmTJagWKU8KcGAhkTdZtkt8ik9b3Zp7hon7qeMTGdJvzmwB7FpMmFvfsNmgJar7nE3mqPT5fsc9BgZEA';

function readEnv(...keys: string[]): string | undefined {
  const legacy: Record<string, string> = {
    DOPPLER_TRUSTBASE_NAMESPACE: 'DOPPLER_TRUSTBASE_NAMESPACE',
    DOPPLER_TRUSTBASE_ENV: 'DOPPLER_TRUSTBASE_ENV',
    DOPPLER_PLATFORM_REGISTRY_DID: 'DOPPLER_PLATFORM_REGISTRY_DID',
    DOPPLER_REGISTRY_TENANT_DID: 'DOPPLER_REGISTRY_TENANT_DID',
    DOPPLER_PACKAGE_CENSUS_VINTAGE: 'DOPPLER_PACKAGE_CENSUS_VINTAGE',
  };
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
    const legacyKey = legacy[key];
    if (legacyKey) {
      const legacyValue = process.env[legacyKey]?.trim();
      if (legacyValue) return legacyValue;
    }
  }
  return undefined;
}

/** SDK / CLI namespace segment (default `doppler`). */
export function resolveDopplerTrustbaseNamespace(): string {
  return (
    readEnv(
      'DOPPLER_TRUSTBASE_NAMESPACE',
      'TR_NAMESPACE',
      'BILLING_TRUSTBASE_NAMESPACE',
      'PLATFORM_TRUSTBASE_NAMESPACE',
      'FW_TRUSTBASE_NAMESPACE',
      'PLACES_TRUSTBASE_NAMESPACE',
    ) ?? DOPPLER_TRUSTBASE_NAMESPACE
  );
}

/** Storage env slug: dev | stage | prod | test. */
export function resolveDopplerTrustbaseEnvSlug(): string {
  return normalizeTrustbaseEnvSlug(
    readEnv('DOPPLER_TRUSTBASE_ENV', 'BILLING_TRUSTBASE_ENV', 'PLATFORM_TRUSTBASE_ENV', 'TR_ENV'),
    process.env.NODE_ENV ?? 'development',
  );
}

/** SDK `environment` field (development | production | test). */
export function resolveDopplerTrustbaseSdkEnvironment(): TrustbaseSdkEnvironment {
  return resolveTrustbaseSdkEnvironment(
    readEnv('DOPPLER_TRUSTBASE_ENV', 'BILLING_TRUSTBASE_ENV', 'PLATFORM_TRUSTBASE_ENV', 'TR_ENV'),
    process.env.NODE_ENV,
  );
}

/** Node / pipeline — env override then canonical platform DID. */
export function resolveDopplerPlatformRegistryDid(): string {
  return (
    process.env.DOPPLER_PLATFORM_REGISTRY_DID?.trim() ||
    process.env.DOPPLER_REGISTRY_TENANT_DID?.trim() ||
    DOPPLER_PLATFORM_REGISTRY_DID
  );
}

/** Default Doppler env for workers, pipeline CLI, and locker scripts. */
export function applyDopplerTrustbaseEnvDefaults(): void {
  if (!readEnv('DOPPLER_TRUSTBASE_NAMESPACE', 'BILLING_TRUSTBASE_NAMESPACE', 'PLATFORM_TRUSTBASE_NAMESPACE')) {
    process.env.DOPPLER_TRUSTBASE_NAMESPACE = DOPPLER_TRUSTBASE_NAMESPACE;
  }
  if (!readEnv('TR_NAMESPACE', 'TR_DEFAULT_NAMESPACE')) {
    process.env.TR_NAMESPACE = resolveDopplerTrustbaseNamespace();
  }
}

/** Fail fast when Doppler would hit the default trustbase namespace or an empty slice. */
export function requireDopplerTrustbaseNamespace(): string {
  const explicitTr = readEnv('TR_NAMESPACE', 'TR_DEFAULT_NAMESPACE');
  if (explicitTr === 'trustbase') {
    throw new Error(
      'Doppler forbids TR_NAMESPACE=trustbase. Export TR_NAMESPACE=doppler or run via yarn trustbase / .envrc.',
    );
  }
  applyDopplerTrustbaseEnvDefaults();
  const namespace = resolveDopplerTrustbaseNamespace().trim();
  if (!namespace) {
    throw new Error(
      'Doppler requires TR_NAMESPACE (app storage namespace). Set TR_NAMESPACE=doppler or use yarn trustbase / .envrc.',
    );
  }
  if (namespace !== DOPPLER_TRUSTBASE_NAMESPACE) {
    throw new Error(
      `Doppler requires namespace ${DOPPLER_TRUSTBASE_NAMESPACE}; resolved ${JSON.stringify(namespace)}. Check TR_NAMESPACE / DOPPLER_TRUSTBASE_NAMESPACE.`,
    );
  }
  return namespace;
}

/** On-disk / keychain segment, e.g. `test.corio`. */
export function resolveDopplerTrustbaseStorageSegment(): string {
  return `${resolveDopplerTrustbaseEnvSlug()}.${resolveDopplerTrustbaseNamespace()}`;
}

/** Pin smoke / integration locker I/O to `test.corio`. */
export function applyDopplerSmokeTrustbaseEnv(): void {
  process.env.TR_ENV = readEnv('TR_ENV') ?? 'test';
  process.env.DOPPLER_TRUSTBASE_ENV = readEnv('DOPPLER_TRUSTBASE_ENV') ?? 'test';
  process.env.DOPPLER_TRUSTBASE_NAMESPACE =
    readEnv('DOPPLER_TRUSTBASE_NAMESPACE') ?? DOPPLER_TRUSTBASE_NAMESPACE;
  process.env.TR_NAMESPACE = resolveDopplerTrustbaseNamespace();

  const keepTenant =
    process.env.BILLING_SMOKE_KEEP_TENANT === '1' ||
    process.env.BILLING_SMOKE_KEEP_TENANT === 'true';
  if (!keepTenant) {
    process.env.DOPPLER_TENANT_SLUG = DOPPLER_TEST_TENANT_SLUG;
  }
}

/**
 * Global identity store. User/agent private keys live under `{env}.trustbase` (unscoped),
 * not the app namespace — only lockers are app-namespaced (`{env}.{namespace}.{userScope}`).
 */
export const TRUSTBASE_IDENTITY_NAMESPACE = 'trustbase';

/** os-keychain service is `{env}.{namespace}.{userScope}`; the scope must be passed or scoped keys never resolve. */
type CorioKeychainConfig = {
  storageType: 'os-keychain' | 'memory';
  root: string;
  namespace: string;
  env: string;
  userScope?: string;
};

export type CorioTrustbaseManagers = {
  users: {
    storageType: 'home-config';
    entityKind: 'users';
    keychain: CorioKeychainConfig;
  };
  agents: {
    storageType: 'home-config';
    entityKind: 'agents';
    keychain: CorioKeychainConfig;
  };
  hosts: { storageType: 'home-config'; entityKind: 'hosts' };
  lockers: {
    moveCorruptedLockers: boolean;
    restorePersistedSelectionOnSetup: boolean;
    namespace: string;
    root: string;
    env: string;
    userDid?: string;
    keychain: CorioKeychainConfig;
  };
};

export function buildCorioTrustbaseManagers(
  root: string,
  userScope: string,
  opts?: { keychainStorageType?: 'os-keychain' | 'memory'; userDid?: string },
): CorioTrustbaseManagers {
  const namespace = resolveDopplerTrustbaseNamespace();
  const env = resolveDopplerTrustbaseEnvSlug();
  const keychainStorageType = opts?.keychainStorageType ?? 'os-keychain';
  const scope = userScope.trim();
  const identityKeychain: CorioKeychainConfig = {
    storageType: keychainStorageType,
    root,
    namespace: TRUSTBASE_IDENTITY_NAMESPACE,
    env,
  };
  const lockerKeychain: CorioKeychainConfig = {
    storageType: keychainStorageType,
    root,
    namespace,
    env,
    ...(scope ? { userScope: scope } : {}),
  };
  return {
    users: {
      storageType: 'home-config',
      entityKind: 'users',
      keychain: identityKeychain,
    },
    agents: {
      storageType: 'home-config',
      entityKind: 'agents',
      keychain: identityKeychain,
    },
    hosts: { storageType: 'home-config', entityKind: 'hosts' },
    lockers: {
      moveCorruptedLockers: true,
      restorePersistedSelectionOnSetup: false,
      namespace,
      root,
      env,
      ...(opts?.userDid?.startsWith('did:') ? { userDid: opts.userDid } : {}),
      keychain: lockerKeychain,
    },
  };
}
