import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DOPPLER_TEST_TENANT_SLUG,
  DOPPLER_TRUSTBASE_NAMESPACE,
  applyDopplerSmokeTrustbaseEnv,
  applyDopplerTrustbaseEnvDefaults,
  requireDopplerTrustbaseNamespace,
  resolveDopplerTrustbaseEnvSlug,
  resolveDopplerTrustbaseNamespace,
  resolveDopplerTrustbaseSdkEnvironment,
  resolveDopplerTrustbaseStorageSegment,
  DOPPLER_TRUSTBASE_IDB_ROOT,
} from '../../../src/tenant/doppler.js';

const ENV_KEYS = [
  'TR_ENV',
  'NODE_ENV',
  'DOPPLER_TRUSTBASE_ENV',
  'DOPPLER_TRUSTBASE_NAMESPACE',
  'TR_NAMESPACE',
  'BILLING_TRUSTBASE_NAMESPACE',
  'PLATFORM_TRUSTBASE_NAMESPACE',
  'DOPPLER_TENANT_SLUG',
  'BILLING_SMOKE_KEEP_TENANT',
] as const;

function snapshotEnv(): Record<string, string | undefined> {
  return Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
}

function restoreEnv(before: Record<string, string | undefined>): void {
  for (const key of ENV_KEYS) {
    const value = before[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

describe('corio trustbase storage', () => {
  let envBefore: Record<string, string | undefined>;

  beforeEach(() => {
    envBefore = snapshotEnv();
  });

  it('DOPPLER_TRUSTBASE_IDB_ROOT is trustbase KV database name', () => {
    expect(DOPPLER_TRUSTBASE_IDB_ROOT).toBe('trustbase');
  });

  it('applyDopplerTrustbaseEnvDefaults sets TR_NAMESPACE=doppler', () => {
    envBefore = snapshotEnv();
    for (const key of ENV_KEYS) delete process.env[key];
    applyDopplerTrustbaseEnvDefaults();
    expect(process.env.TR_NAMESPACE).toBe('doppler');
    expect(process.env.DOPPLER_TRUSTBASE_NAMESPACE).toBe('doppler');
  });

  afterEach(() => {
    restoreEnv(envBefore);
  });

  it('defaults namespace to doppler', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    expect(resolveDopplerTrustbaseNamespace()).toBe(DOPPLER_TRUSTBASE_NAMESPACE);
  });

  it('maps vitest NODE_ENV=test to test.corio segment', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.NODE_ENV = 'test';
    expect(resolveDopplerTrustbaseEnvSlug()).toBe('test');
    expect(resolveDopplerTrustbaseStorageSegment()).toBe('test.doppler');
    expect(resolveDopplerTrustbaseSdkEnvironment()).toBe('test');
  });

  it('applyDopplerSmokeTrustbaseEnv pins test.corio and test tenant', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.DOPPLER_TENANT_SLUG = 'demo-tenant';
    applyDopplerSmokeTrustbaseEnv();
    expect(resolveDopplerTrustbaseStorageSegment()).toBe('test.doppler');
    expect(process.env.DOPPLER_TENANT_SLUG).toBe(DOPPLER_TEST_TENANT_SLUG);
  });

  it('requireDopplerTrustbaseNamespace rejects default trustbase namespace', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.TR_NAMESPACE = 'trustbase';
    expect(() => requireDopplerTrustbaseNamespace()).toThrow(/forbids TR_NAMESPACE=trustbase/);
  });

  it('applyDopplerSmokeTrustbaseEnv keeps tenant when BILLING_SMOKE_KEEP_TENANT=1', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.DOPPLER_TENANT_SLUG = 'demo-tenant';
    process.env.BILLING_SMOKE_KEEP_TENANT = '1';
    applyDopplerSmokeTrustbaseEnv();
    expect(process.env.DOPPLER_TENANT_SLUG).toBe('demo-tenant');
  });
});
