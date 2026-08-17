/**
 * Build Vortex Registry package rows from publish summaries (pure — no SDK I/O).
 */

import {
  PLATFORM_CENSUS_CATALOG_NAME,
  PLATFORM_COVERAGE_CATALOG_NAME,
  PLATFORM_GEOREF_CATALOG_NAME,
  PLATFORM_MIGRATION_CATALOG_NAME,
  PLATFORM_VENUES_CATALOG_NAME,
  PLATFORM_WEATHER_CATALOG_NAME,
} from '../lockers/index.js';
import { buildPlatformManifestV1 } from './build-platform-manifest.js';
import type { PublishLockerSummary } from './publish-platform-lockers.js';
import type { RegistryIngestBody, RegistryPackageV1 } from './registry-types.js';
import { resolveDopplerPlatformRegistryDid } from '@doppler-group/globe-shapes-build/tenant';

export type RegistryPackageBuildInput = {
  lockers: PublishLockerSummary[];
  gatewayUrl?: string;
};

export function resolveVortexHostForPublish(): string | undefined {
  const host =
    process.env.VORTEX_HOST?.trim() ||
    process.env.FW_VORTEX_HOST?.trim() ||
    process.env.BILLING_VORTEX_HOST?.trim();
  return host || undefined;
}

export function shouldIngestRegistryAfterPublish(): boolean {
  const host = resolveVortexHostForPublish();
  if (!host) return false;
  const flag = process.env.VORTEX_REGISTRY_INGEST?.trim()?.toLowerCase();
  if (flag === '0' || flag === 'false' || flag === 'no') return false;
  return true;
}

export function censusRegistryPackageId(): string {
  return (
    process.env.DOPPLER_PACKAGE_CENSUS_VINTAGE?.trim() ||
    process.env.DOPPLER_PACKAGE_CENSUS?.trim() ||
    'demographics-acs-2024'
  );
}

function lockerSummary(
  lockers: PublishLockerSummary[],
  name: string
): PublishLockerSummary | undefined {
  return lockers.find(entry => entry.name === name);
}

function catalogPackage(input: {
  packageId: string;
  summary: PublishLockerSummary;
  lockerAlias: string;
  description: string;
  resolve: 'catalog-region' | 'vortex-place';
  shardPattern?: string;
  gatewayUrl?: string;
  vintage?: string;
}): RegistryPackageV1 {
  return {
    packageId: input.packageId,
    lockerDid: input.summary.did!,
    lockerAlias: input.lockerAlias,
    visibility: 'public',
    description: input.description,
    ...(input.vintage ? { vintage: input.vintage } : {}),
    topology: {
      kind: input.resolve === 'vortex-place' ? 'sharded' : 'catalog',
      resolve: input.resolve,
      catalogAlias: input.lockerAlias,
      ...(input.shardPattern ? { shardPattern: input.shardPattern } : {}),
      ...(input.gatewayUrl ? { gatewayUrl: input.gatewayUrl } : {}),
    },
  };
}

export function buildRegistryPackagesFromPublish(
  input: RegistryPackageBuildInput
): RegistryPackageV1[] {
  const packages: RegistryPackageV1[] = [];
  const gatewayUrl = input.gatewayUrl?.trim() || undefined;

  const geoCatalog = lockerSummary(input.lockers, PLATFORM_GEOREF_CATALOG_NAME);
  if (geoCatalog?.did) {
    packages.push(
      catalogPackage({
        packageId: 'georef-conus',
        summary: geoCatalog,
        lockerAlias: PLATFORM_GEOREF_CATALOG_NAME,
        description: 'Georef catalog and H3 region index',
        resolve: 'catalog-region',
        gatewayUrl,
      })
    );
  }

  const censusCatalog = lockerSummary(input.lockers, PLATFORM_CENSUS_CATALOG_NAME);
  if (censusCatalog?.did) {
    let shardPattern = 'platform-{regionId}';
    try {
      const manifest = buildPlatformManifestV1();
      const layer = manifest.layers.find(entry => entry.layerId === 'demographics-conus');
      if (layer?.lockerNamePattern) {
        shardPattern = layer.lockerNamePattern;
      }
    } catch {
      // catalog-only publish — keep default shard pattern
    }

    const packageId = censusRegistryPackageId();
    packages.push(
      catalogPackage({
        packageId,
        summary: censusCatalog,
        lockerAlias: PLATFORM_CENSUS_CATALOG_NAME,
        description: 'Demographics ACS catalog and regional shards',
        resolve: 'vortex-place',
        shardPattern,
        gatewayUrl,
        vintage: packageId.replace(/^demographics-acs-/, '') || undefined,
      })
    );
  }

  const venuesCatalog = lockerSummary(input.lockers, PLATFORM_VENUES_CATALOG_NAME);
  if (venuesCatalog?.did) {
    packages.push(
      catalogPackage({
        packageId: 'venues-conus',
        summary: venuesCatalog,
        lockerAlias: PLATFORM_VENUES_CATALOG_NAME,
        description: 'Platform venues brands catalog',
        resolve: 'catalog-region',
        gatewayUrl,
      })
    );
  }

  const coverageCatalog = lockerSummary(input.lockers, PLATFORM_COVERAGE_CATALOG_NAME);
  if (coverageCatalog?.did) {
    packages.push(
      catalogPackage({
        packageId: 'coverage-fcc',
        summary: coverageCatalog,
        lockerAlias: PLATFORM_COVERAGE_CATALOG_NAME,
        description: 'FCC fixed coverage catalog and DMA shards',
        resolve: 'vortex-place',
        shardPattern: 'coverage-{regionId}',
        gatewayUrl,
      })
    );
  }

  const migrationCatalog = lockerSummary(input.lockers, PLATFORM_MIGRATION_CATALOG_NAME);
  if (migrationCatalog?.did) {
    packages.push(
      catalogPackage({
        packageId: 'migration-2024',
        summary: migrationCatalog,
        lockerAlias: PLATFORM_MIGRATION_CATALOG_NAME,
        description: 'Migration flows catalog and regional shards',
        resolve: 'vortex-place',
        shardPattern: 'platform-{regionId}',
        gatewayUrl,
        vintage: '2024',
      })
    );
  }

  const weatherCatalog = lockerSummary(input.lockers, PLATFORM_WEATHER_CATALOG_NAME);
  if (weatherCatalog?.did) {
    packages.push(
      catalogPackage({
        packageId: 'weather-normals',
        summary: weatherCatalog,
        lockerAlias: PLATFORM_WEATHER_CATALOG_NAME,
        description: 'Weather normals catalog and regional shards',
        resolve: 'vortex-place',
        shardPattern: 'platform-{regionId}',
        gatewayUrl,
      })
    );
  }

  return packages;
}

export function buildBulkRegistryIngestBody(
  packages: RegistryPackageV1[]
): RegistryIngestBody {
  return {
    packages,
    tenantDid: resolveDopplerPlatformRegistryDid(),
  };
}
