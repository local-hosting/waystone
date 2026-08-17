/**
 * Register published platform lockers on the Vortex Registry index after Rally push.
 */

import { randomUUID } from 'node:crypto';
import type { SecureUserIdentity } from '@trustbase/core';
import { DIDJWTUtils } from '@trustbase/core';
import type { TrustbaseSDK } from '@trustbase/sdk';
import {
  buildBulkRegistryIngestBody,
  buildRegistryPackagesFromPublish,
  resolveVortexHostForPublish,
  shouldIngestRegistryAfterPublish,
  type RegistryPackageBuildInput,
} from './registry-packages.js';
import type { RegistryIngestBody, RegistryPackageV1 } from './registry-types.js';
import { resolveDopplerPlatformRegistryDid } from '@doppler-group/globe-shapes-build/tenant';
import { requireActiveOperator } from './sdk-session.js';

export type RegistryIngestOptions = RegistryPackageBuildInput;

export type RegistryIngestResult = {
  host: string;
  registered: string[];
  skipped: string[];
  failures: { packageId: string; error: string }[];
};

export {
  buildBulkRegistryIngestBody,
  buildRegistryPackagesFromPublish,
  censusRegistryPackageId,
  resolveVortexHostForPublish,
  shouldIngestRegistryAfterPublish,
  type RegistryPackageBuildInput,
} from './registry-packages.js';

function registryApiBase(host: string): string {
  return `${host.replace(/\/$/, '')}/api/registry/packages`;
}

async function bearerFromEnv(): Promise<string | null> {
  const token =
    process.env.VORTEX_REGISTRY_TOKEN?.trim() ||
    process.env.VORTEX_BROKER_TOKEN?.trim();
  return token || null;
}

async function fetchVortexBrokerDid(host: string): Promise<string | null> {
  try {
    const response = await fetch(`${host.replace(/\/$/, '')}/api/pairing/broker`);
    if (!response.ok) return null;
    const payload = (await response.json()) as { did?: string };
    return payload.did?.trim() || null;
  } catch {
    return null;
  }
}

async function jwtForLockerOwner(
  operator: SecureUserIdentity,
  lockerDid: string,
  brokerDid: string
): Promise<string> {
  return DIDJWTUtils.createJWT(
    {
      subject: operator.did,
      audience: brokerDid,
      expiresIn: '1h',
      claims: {
        jti: randomUUID(),
        lockers: { [lockerDid]: { role: 'owner' } },
      },
    },
    operator
  );
}

async function postRegistryPackages(
  host: string,
  body: RegistryIngestBody,
  authorization: string
): Promise<void> {
  const ingestUrl = `${registryApiBase(host)}/ingest`;
  const response = await fetch(ingestUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: authorization.startsWith('Bearer ')
        ? authorization
        : `Bearer ${authorization}`,
    },
    body: JSON.stringify(body),
  });
  if (response.ok) {
    return;
  }
  const detail = await response.text().catch(() => '');
  throw new Error(
    `registry ingest failed (${response.status})${detail ? `: ${detail.slice(0, 240)}` : ''}`
  );
}

function registryPlatformDid(): string {
  return resolveDopplerPlatformRegistryDid();
}



async function registerRegistryPackage(
  host: string,
  pkg: RegistryPackageV1,
  authorization: string,
  tenantDid?: string
): Promise<void> {
  const tenant = tenantDid?.trim();
  const url = tenant
    ? `${registryApiBase(host)}?tenant=${encodeURIComponent(tenant)}`
    : registryApiBase(host);
  const body = tenant ? { ...pkg, tenantDid: tenant } : pkg;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: authorization.startsWith('Bearer ')
        ? authorization
        : `Bearer ${authorization}`,
    },
    body: JSON.stringify(body),
  });
  if (response.ok || response.status === 409) {
    return;
  }
  const detail = await response.text().catch(() => '');
  throw new Error(
    `registry register ${pkg.packageId} failed (${response.status})${detail ? `: ${detail.slice(0, 240)}` : ''}`
  );
}

export async function ingestPublishedRegistryPackages(
  sdk: TrustbaseSDK,
  input: RegistryIngestOptions
): Promise<RegistryIngestResult | null> {
  const host = resolveVortexHostForPublish();
  if (!host || !shouldIngestRegistryAfterPublish()) {
    return null;
  }

  const packages = buildRegistryPackagesFromPublish(input);
  if (!packages.length) {
    return { host, registered: [], skipped: [], failures: [] };
  }

  const registered: string[] = [];
  const skipped: string[] = [];
  const failures: { packageId: string; error: string }[] = [];

  const brokerToken = await bearerFromEnv();
  if (brokerToken) {
    try {
      await postRegistryPackages(host, buildBulkRegistryIngestBody(packages), brokerToken);
      registered.push(...packages.map(pkg => pkg.packageId));
      console.error(`[deliver] vortex registry ingest ${registered.length} packages`);
      return { host, registered, skipped, failures };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(
        `[deliver] vortex registry bulk ingest failed — falling back to per-package register: ${message}`
      );
    }
  }

  const operator = await requireActiveOperator(sdk);
  const brokerDid =
    (await fetchVortexBrokerDid(host)) ||
    process.env.VORTEX_BROKER_DID?.trim() ||
    operator.did;
  for (const pkg of packages) {
    try {
      const jwt = await jwtForLockerOwner(operator, pkg.lockerDid, brokerDid);
      await registerRegistryPackage(host, pkg, jwt, registryPlatformDid());
      registered.push(pkg.packageId);
    } catch (err) {
      failures.push({
        packageId: pkg.packageId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  if (registered.length) {
    console.error(`[deliver] vortex registry registered ${registered.length} packages`);
  }
  if (failures.length) {
    for (const failure of failures) {
      console.error(`[deliver] registry failed ${failure.packageId}: ${failure.error}`);
    }
  }

  return { host, registered, skipped, failures };
}
