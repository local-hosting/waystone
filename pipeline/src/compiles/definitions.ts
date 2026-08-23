import {
  PLATFORM_DOMAINS,
  defaultCompileTargetIds,
  resolveCompileIds,
  DOMAIN_ALIASES,
  type PlatformDomain,
} from './domains.js';
import { defineCompileTarget, type CompileTarget } from '../pipeline/types.js';

function toCompileTarget(domain: PlatformDomain): CompileTarget {
  return defineCompileTarget({
    id: domain.targetId,
    description: domain.description,
    dataRoot: domain.dataRoot,
    defaultCompile: domain.defaultCompile,
    dependsOn: domain.dependsOn,
    compile: domain.compile,
  });
}

export const georefConusTarget = toCompileTarget(PLATFORM_DOMAINS[0]);
export const COMPILE_TARGETS: CompileTarget[] = PLATFORM_DOMAINS.map(toCompileTarget);

const COMPILE_TARGET_BY_ID = new Map(COMPILE_TARGETS.map((s) => [s.id, s]));

export function getCompileTarget(id: string): CompileTarget {
  const target = COMPILE_TARGET_BY_ID.get(id);
  if (!target) {
    throw new Error(
      `Unknown compile target "${id}". Known: ${COMPILE_TARGETS.map((s) => s.id).join(', ')}`
    );
  }
  return target;
}

export function resolveCompileOrder(targetIds: string[]): CompileTarget[] {
  const requested = new Set(targetIds);
  const ordered: CompileTarget[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function visit(id: string): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) {
      throw new Error(`Circular compile dependency involving "${id}"`);
    }
    visiting.add(id);
    const target = getCompileTarget(id);
    for (const dep of target.dependsOn ?? []) {
      if (requested.has(dep)) {
        visit(dep);
      }
    }
    visiting.delete(id);
    visited.add(id);
    ordered.push(target);
  }

  for (const id of targetIds) {
    visit(id);
  }
  return ordered;
}

export {
  defaultCompileTargetIds,
  resolveCompileIds,
  DOMAIN_ALIASES as COMPILE_ALIASES,
};
