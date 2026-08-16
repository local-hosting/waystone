import type { CompileStepId } from '../pipeline/types.js';

/** Compile stack — consumes adapter data/; ingest adapters live in `adapters/`. */
export type PlatformDomain = {
  stackId: string;
  description: string;
  /** Primary data dir under `adapters/{id}/data`. */
  dataRoot: string;
  defaultCompile: boolean;
  dependsOn?: string[];
  compile: CompileStepId[];
};

export const PLATFORM_DOMAINS: PlatformDomain[] = [
  {
    stackId: 'georef-conus',
    description: 'CONUS georef — ZIP↔H3 r5 crosswalks, county/DMA shapes',
    dataRoot: 'census',
    defaultCompile: true,
    compile: ['extract', 'normalize', 'crosswalk', 'derive', 'validate'],
  },
  {
    stackId: 'platform-geo',
    description:
      '@deprecated Local GeoJSON locker buckets — never wired to Trustbase publish; use Globe CDN for shapes',
    dataRoot: 'census',
    defaultCompile: false,
    compile: ['extract', 'shard', 'validate'],
  },
  {
    stackId: 'demographics-conus',
    description: 'ZIP demographics → DMA bundles (census-{dma} lockers); H3 r5 cell shards are build-only',
    dataRoot: 'census/zips.json',
    defaultCompile: true,
    dependsOn: ['georef-conus'],
    compile: ['extract', 'shard', 'validate'],
  },
  {
    stackId: 'coverage-conus',
    description: 'FCC broadband metrics → DMA bundles (coverage-{dma} lockers); H3 r5 via demographics marketCells',
    dataRoot: 'fcc',
    defaultCompile: false,
    dependsOn: ['demographics-conus'],
    compile: ['extract', 'shard', 'validate'],
  },
  {
    stackId: 'migration-conus',
    description: 'County migration heatmap → regional lockers (migration-{region}); Census B07003',
    dataRoot: 'census/counties/migration.json',
    defaultCompile: false,
    dependsOn: ['georef-conus'],
    compile: ['extract', 'shard', 'validate'],
  },
  {
    stackId: 'ratings-conus',
    description: 'Venue ratings/reviews → ratings-{placeId} lockers (from enrichment ingest)',
    dataRoot: 'enrichment/data',
    defaultCompile: false,
    dependsOn: ['georef-conus'],
    compile: ['extract', 'shard', 'validate'],
  },
  {
    stackId: 'weather-conus',
    description: 'County climate normals → regional lockers (weather-{region})',
    dataRoot: 'census/counties/normals.json',
    defaultCompile: false,
    dependsOn: ['georef-conus'],
    compile: ['extract', 'shard', 'validate'],
  },
];

const DOMAIN_BY_STACK = new Map(
  PLATFORM_DOMAINS.map((d) => [d.stackId, d] as const)
);

export function getDomainByStack(stackId: string): PlatformDomain | undefined {
  return DOMAIN_BY_STACK.get(stackId);
}

/** Short names for stack CLI (`yarn build georef`, etc.). */
export const DOMAIN_ALIASES: Record<string, string> = {
  georef: 'georef-conus',
  census: 'georef-conus',
  geo: 'platform-geo',
  platform: 'platform-geo',
  'platform-geo': 'platform-geo',
  demographics: 'demographics-conus',
  acs: 'demographics-conus',
  coverage: 'coverage-conus',
  fcc: 'coverage-conus',
  migration: 'migration-conus',
  weather: 'weather-conus',
  ratings: 'ratings-conus',
};

export function resolveStackIds(arg: string | undefined): string[] {
  if (!arg || arg === 'all') {
    return defaultCompileStackIds();
  }
  const mapped = DOMAIN_ALIASES[arg];
  if (mapped) {
    return [mapped];
  }
  return [arg];
}

export function defaultCompileStackIds(): string[] {
  return PLATFORM_DOMAINS.filter((d) => d.defaultCompile).map((d) => d.stackId);
}
