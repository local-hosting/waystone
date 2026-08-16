import { describe, expect, it } from 'vitest';
import {
  DOPPLER_PLATFORM_REGISTRY_DID,
  DOPPLER_PLATFORM_TRUSTBASE_ALIAS,
  resolveDopplerPlatformRegistryDid,
} from '../../../host/tenant/doppler.js';

describe('corio platform identity', () => {
  it('uses upbeat-leather-sealion as platform alias', () => {
    expect(DOPPLER_PLATFORM_TRUSTBASE_ALIAS).toBe('upbeat-leather-sealion');
  });

  it('resolveDopplerPlatformRegistryDid defaults to canonical DID', () => {
    const prev = process.env.DOPPLER_PLATFORM_REGISTRY_DID;
    delete process.env.DOPPLER_PLATFORM_REGISTRY_DID;
    expect(resolveDopplerPlatformRegistryDid()).toBe(DOPPLER_PLATFORM_REGISTRY_DID);
    if (prev) process.env.DOPPLER_PLATFORM_REGISTRY_DID = prev;
  });
});
