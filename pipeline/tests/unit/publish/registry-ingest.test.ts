import { describe, expect, it } from 'vitest';
import {
  buildRegistryPackagesFromPublish,
  censusRegistryPackageId,
  shouldIngestRegistryAfterPublish,
} from '../../../src/publish/registry-packages.js';
import { buildBulkRegistryIngestBody } from '../../../src/publish/registry-packages.js';
import { DOPPLER_PLATFORM_REGISTRY_DID } from '@doppler-group/globe-shapes-build/tenant';

describe('registry-ingest', () => {
  it('censusRegistryPackageId defaults to demographics-acs-2024', () => {
    const prev = process.env.DOPPLER_PACKAGE_CENSUS_VINTAGE;
    delete process.env.DOPPLER_PACKAGE_CENSUS_VINTAGE;
    expect(censusRegistryPackageId()).toBe('demographics-acs-2024');
    if (prev) process.env.DOPPLER_PACKAGE_CENSUS_VINTAGE = prev;
  });

  it('shouldIngestRegistryAfterPublish is false without VORTEX_HOST', () => {
    const prevHost = process.env.VORTEX_HOST;
    const prevFlag = process.env.VORTEX_REGISTRY_INGEST;
    delete process.env.VORTEX_HOST;
    delete process.env.FW_VORTEX_HOST;
    delete process.env.VORTEX_REGISTRY_INGEST;
    expect(shouldIngestRegistryAfterPublish()).toBe(false);
    if (prevHost) process.env.VORTEX_HOST = prevHost;
    if (prevFlag) process.env.VORTEX_REGISTRY_INGEST = prevFlag;
  });

  it('buildRegistryPackagesFromPublish maps catalog lockers to registry rows', () => {
    const packages = buildRegistryPackagesFromPublish({
      gatewayUrl: 'http://localhost:4000',
      lockers: [
        { name: 'geo-catalog', did: 'did:key:geo', itemCount: 2 },
        { name: 'census-catalog', did: 'did:key:census', itemCount: 1 },
        { name: 'venues-catalog', did: 'did:key:venues', itemCount: 3 },
      ],
    });

    expect(packages.map(pkg => pkg.packageId)).toEqual([
      'georef-conus',
      censusRegistryPackageId(),
      'venues-conus',
    ]);

    const census = packages.find(pkg => pkg.packageId === censusRegistryPackageId());
    expect(census?.topology.resolve).toBe('vortex-place');
    expect(census?.topology.catalogAlias).toBe('census-catalog');
    expect(census?.topology.gatewayUrl).toBe('http://localhost:4000');
  });

  it('buildBulkRegistryIngestBody includes platform tenantDid', () => {
    const packages = buildRegistryPackagesFromPublish({
      gatewayUrl: 'http://localhost:4000',
      lockers: [{ name: 'geo-catalog', did: 'did:key:geo', itemCount: 1 }],
    });
    const body = buildBulkRegistryIngestBody(packages);
    expect(body.tenantDid).toBe(DOPPLER_PLATFORM_REGISTRY_DID);
    expect(body.packages).toEqual(packages);
  });
});
