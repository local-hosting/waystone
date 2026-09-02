import type { CompileStepId } from '../pipeline/types.js';

/** GeoJSON / CDN compile targets — attribute layers live in fieldwise-feeds. */
export type PlatformDomain = {
  targetId: string;
  description: string;
  dataRoot: string;
  defaultCompile: boolean;
  dependsOn?: string[];
  compile: CompileStepId[];
};

export const PLATFORM_DOMAINS: PlatformDomain[] = [
  {
    targetId: 'geo-index',
    description: 'Global H3 cell crosswalk rollups for CDN /h3',
    dataRoot: 'census',
    defaultCompile: true,
    compile: ['crosswalk', 'derive', 'validate'],
  },
  {
    targetId: 'us-geo-index',
    description: 'US crosswalk — ZIP/DMA/county crosswalks and CONUS shapes for CDN export',
    dataRoot: 'census',
    defaultCompile: true,
    dependsOn: ['geo-index'],
    compile: ['extract', 'normalize', 'crosswalk', 'derive', 'validate'],
  },
];

const DOMAIN_BY_TARGET = new Map(
  PLATFORM_DOMAINS.map((d) => [d.targetId, d] as const)
);

export function getDomainByTarget(targetId: string): PlatformDomain | undefined {
  return DOMAIN_BY_TARGET.get(targetId);
}

export const DOMAIN_ALIASES: Record<string, string> = {
  crosswalk: 'us-geo-index',
  census: 'us-geo-index',
  h3: 'geo-index',
};

export function resolveCompileIds(arg: string | undefined): string[] {
  if (!arg || arg === 'all') {
    return defaultCompileTargetIds();
  }
  const mapped = DOMAIN_ALIASES[arg];
  if (mapped) {
    return [mapped];
  }
  return [arg];
}

export function defaultCompileTargetIds(): string[] {
  return PLATFORM_DOMAINS.filter((d) => d.defaultCompile).map((d) => d.targetId);
}
