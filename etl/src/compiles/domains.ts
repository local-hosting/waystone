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
    targetId: 'h3-index',
    description: 'Global H3 cell crosswalk rollups for CDN /h3',
    dataRoot: 'census',
    defaultCompile: true,
    compile: ['crosswalk', 'derive', 'validate'],
  },
  {
    targetId: 'us-crosswalk',
    description: 'US crosswalk — ZIP/DMA/county crosswalks and CONUS shapes for CDN export',
    dataRoot: 'census',
    defaultCompile: true,
    dependsOn: ['h3-index'],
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
  crosswalk: 'us-crosswalk',
  census: 'us-crosswalk',
  h3: 'h3-index',
  'geo-index': 'h3-index',
  'us-geo-index': 'us-crosswalk',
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
