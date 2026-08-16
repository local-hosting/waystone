import {
  PLATFORM_DOMAINS,
  defaultCompileStackIds,
  resolveStackIds,
  DOMAIN_ALIASES,
  type PlatformDomain,
} from './domains.js';
import { defineStack, type StackDefinition } from '../pipeline/types.js';

function toStackDefinition(domain: PlatformDomain): StackDefinition {
  return defineStack({
    id: domain.stackId,
    description: domain.description,
    dataRoot: domain.dataRoot,
    defaultCompile: domain.defaultCompile,
    dependsOn: domain.dependsOn,
    compile: domain.compile,
  });
}

/** CONUS georef: extract → normalize → crosswalk → derive → validate. */
export const georefConusStack = toStackDefinition(PLATFORM_DOMAINS[0]);

/** Toggleable GeoJSON layers (DMA, ZCTA, tract) for map viz. */
export const platformGeoStack = toStackDefinition(PLATFORM_DOMAINS[1]);

/** CONUS demographics: ACS by ZCTA sharded to H3 cells. */
export const demographicsConusStack = toStackDefinition(PLATFORM_DOMAINS[2]);

/** FCC/Census coverage — ingest-only today. */
export const coverageConusStack = toStackDefinition(PLATFORM_DOMAINS[3]);

export const ALL_STACKS: StackDefinition[] = PLATFORM_DOMAINS.map(toStackDefinition);

const STACK_BY_ID = new Map(ALL_STACKS.map((s) => [s.id, s]));

export function getStack(id: string): StackDefinition {
  const stack = STACK_BY_ID.get(id);
  if (!stack) {
    throw new Error(
      `Unknown stack "${id}". Known: ${ALL_STACKS.map((s) => s.id).join(', ')}`
    );
  }
  return stack;
}

/** Topological order respecting `dependsOn`. */
export function resolveStackOrder(stackIds: string[]): StackDefinition[] {
  const requested = new Set(stackIds);
  const ordered: StackDefinition[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function visit(id: string): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) {
      throw new Error(`Circular stack dependency involving "${id}"`);
    }
    visiting.add(id);
    const stack = getStack(id);
    for (const dep of stack.dependsOn ?? []) {
      if (requested.has(dep)) {
        visit(dep);
      }
    }
    visiting.delete(id);
    visited.add(id);
    ordered.push(stack);
  }

  for (const id of stackIds) {
    visit(id);
  }
  return ordered;
}

export {
  defaultCompileStackIds,
  resolveStackIds,
  DOMAIN_ALIASES as STACK_ALIASES,
};
