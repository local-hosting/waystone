import { describe, expect, it } from 'vitest';
import {
  PLATFORM_REGISTRY_DID,
  PLATFORM_TRUSTBASE_ALIAS,
  resolvePlatformRegistryDid,
} from '../../../src/tenant/doppler.js';

describe('corio platform identity', () => {
  it('uses upbeat-leather-sealion as platform alias', () => {
    expect(PLATFORM_TRUSTBASE_ALIAS).toBe('upbeat-leather-sealion');
  });

  it('resolvePlatformRegistryDid defaults to canonical DID', () => {
    const prev = process.env.PLATFORM_REGISTRY_DID;
    delete process.env.PLATFORM_REGISTRY_DID;
    expect(resolvePlatformRegistryDid()).toBe(PLATFORM_REGISTRY_DID);
    if (prev) process.env.PLATFORM_REGISTRY_DID = prev;
  });
});
