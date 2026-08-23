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
    targetId: 'us-geo-index',
    description: 'CONUS georef — ZIP↔H3 r5 crosswalks, county/DMA shapes for CDN export',
    dataRoot: 'census',
    defaultCompile: true,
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
  georef: 'us-geo-index',
  census: 'us-geo-index',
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
