import { describe, expect, it } from 'vitest';
import {
  CORIO_PLATFORM_REGISTRY_DID,
  CORIO_PLATFORM_TRUSTBASE_ALIAS,
  resolveCorioPlatformRegistryDid,
} from '../../../src/tenant/corio.js';

describe('corio platform identity', () => {
  it('uses upbeat-leather-sealion as platform alias', () => {
    expect(CORIO_PLATFORM_TRUSTBASE_ALIAS).toBe('upbeat-leather-sealion');
  });

  it('resolveCorioPlatformRegistryDid defaults to canonical DID', () => {
    const prev = process.env.CORIO_PLATFORM_REGISTRY_DID;
    delete process.env.CORIO_PLATFORM_REGISTRY_DID;
    expect(resolveCorioPlatformRegistryDid()).toBe(CORIO_PLATFORM_REGISTRY_DID);
    if (prev) process.env.CORIO_PLATFORM_REGISTRY_DID = prev;
  });
});
