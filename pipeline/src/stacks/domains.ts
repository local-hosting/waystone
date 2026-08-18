import type { CompileStepId } from '../pipeline/types.js';

/** GeoJSON / CDN compile stacks — attribute lockers live in pipelines/fieldwise-feeds. */
export type PlatformDomain = {
  stackId: string;
  description: string;
  dataRoot: string;
  defaultCompile: boolean;
  dependsOn?: string[];
  compile: CompileStepId[];
};

export const PLATFORM_DOMAINS: PlatformDomain[] = [
  {
    stackId: 'us-geo-index',
    description: 'CONUS georef — ZIP↔H3 r5 crosswalks, county/DMA shapes for CDN export',
    dataRoot: 'census',
    defaultCompile: true,
    compile: ['extract', 'normalize', 'crosswalk', 'derive', 'validate'],
  },
  {
    stackId: 'platform-geo',
    description: 'Optional GeoJSON layer buckets for map viz (local build only)',
    dataRoot: 'census',
    defaultCompile: false,
    compile: ['extract', 'shard', 'validate'],
  },
];

const DOMAIN_BY_STACK = new Map(
  PLATFORM_DOMAINS.map((d) => [d.stackId, d] as const)
);

export function getDomainByStack(stackId: string): PlatformDomain | undefined {
  return DOMAIN_BY_STACK.get(stackId);
}

export const DOMAIN_ALIASES: Record<string, string> = {
  georef: 'us-geo-index',
  census: 'us-geo-index',
  geo: 'platform-geo',
  platform: 'platform-geo',
  'platform-geo': 'platform-geo',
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
