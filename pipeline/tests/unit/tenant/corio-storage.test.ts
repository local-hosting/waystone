import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CORIO_TEST_TENANT_SLUG,
  CORIO_TRUSTBASE_NAMESPACE,
  applyCorioSmokeTrustbaseEnv,
  applyCorioTrustbaseEnvDefaults,
  requireCorioTrustbaseNamespace,
  resolveCorioTrustbaseEnvSlug,
  resolveCorioTrustbaseNamespace,
  resolveCorioTrustbaseSdkEnvironment,
  resolveCorioTrustbaseStorageSegment,
  CORIO_TRUSTBASE_IDB_ROOT,
} from '../../../src/tenant/corio.js';

const ENV_KEYS = [
  'TR_ENV',
  'NODE_ENV',
  'CORIO_TRUSTBASE_ENV',
  'CORIO_TRUSTBASE_NAMESPACE',
  'TR_NAMESPACE',
  'BILLING_TRUSTBASE_NAMESPACE',
  'PLATFORM_TRUSTBASE_NAMESPACE',
  'CORIO_TENANT_SLUG',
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

  it('CORIO_TRUSTBASE_IDB_ROOT is trustbase KV database name', () => {
    expect(CORIO_TRUSTBASE_IDB_ROOT).toBe('trustbase');
  });

  it('applyCorioTrustbaseEnvDefaults sets TR_NAMESPACE=corio', () => {
    envBefore = snapshotEnv();
    for (const key of ENV_KEYS) delete process.env[key];
    applyCorioTrustbaseEnvDefaults();
    expect(process.env.TR_NAMESPACE).toBe('corio');
    expect(process.env.CORIO_TRUSTBASE_NAMESPACE).toBe('corio');
  });

  afterEach(() => {
    restoreEnv(envBefore);
  });

  it('defaults namespace to corio', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    expect(resolveCorioTrustbaseNamespace()).toBe(CORIO_TRUSTBASE_NAMESPACE);
  });

  it('maps vitest NODE_ENV=test to test.corio segment', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.NODE_ENV = 'test';
    expect(resolveCorioTrustbaseEnvSlug()).toBe('test');
    expect(resolveCorioTrustbaseStorageSegment()).toBe('test.corio');
    expect(resolveCorioTrustbaseSdkEnvironment()).toBe('test');
  });

  it('applyCorioSmokeTrustbaseEnv pins test.corio and test tenant', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.CORIO_TENANT_SLUG = 'demo-tenant';
    applyCorioSmokeTrustbaseEnv();
    expect(resolveCorioTrustbaseStorageSegment()).toBe('test.corio');
    expect(process.env.CORIO_TENANT_SLUG).toBe(CORIO_TEST_TENANT_SLUG);
  });

  it('requireCorioTrustbaseNamespace rejects default trustbase namespace', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.TR_NAMESPACE = 'trustbase';
    expect(() => requireCorioTrustbaseNamespace()).toThrow(/forbids TR_NAMESPACE=trustbase/);
  });

  it('applyCorioSmokeTrustbaseEnv keeps tenant when BILLING_SMOKE_KEEP_TENANT=1', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.CORIO_TENANT_SLUG = 'demo-tenant';
    process.env.BILLING_SMOKE_KEEP_TENANT = '1';
    applyCorioSmokeTrustbaseEnv();
    expect(process.env.CORIO_TENANT_SLUG).toBe('demo-tenant');
  });
});
