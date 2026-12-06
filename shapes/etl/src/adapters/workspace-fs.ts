import * as fs from 'fs';
import type { AdapterCleanTarget, AdapterPhaseContext } from '../types/adapter-lifecycle.js';
import type {
  AdapterCompileWorkspace,
  AdapterDeliverWorkspace,
  AdapterWorkspace,
} from './types.js';
import { relFromRoot } from './root.js';

export function removePath(absPath: string): boolean {
  if (!fs.existsSync(absPath)) return false;
  fs.rmSync(absPath, { recursive: true, force: true });
  return true;
}

export function resolveAdapterCleanTargets(ctx: AdapterPhaseContext): AdapterCleanTarget[] {
  if (ctx.clean === 'all' || ctx.clean === undefined) {
    return ['data', 'staging', 'compile', 'deliver'];
  }
  return [...ctx.clean];
}

function compileBuildDir(paths: AdapterWorkspace): string | undefined {
  return 'compileBuild' in paths
    ? (paths as AdapterCompileWorkspace).compileBuild
    : undefined;
}

export function cleanAdapterWorkspace(
  paths: AdapterWorkspace,
  ctx: AdapterPhaseContext
): string[] {
  const removed: string[] = [];
  const targets = resolveAdapterCleanTargets(ctx);

  for (const target of targets) {
    let dir: string | undefined;
    if (target === 'data') dir = paths.data;
    else if (target === 'staging') dir = paths.staging;
    else if (target === 'compile') dir = compileBuildDir(paths);
    else if (target === 'deliver' && 'deliverBuild' in paths) {
      dir = (paths as AdapterDeliverWorkspace).deliverBuild;
    }
    if (!dir) continue;

    if (ctx.dryRun) {
      removed.push(`would remove ${relFromRoot(dir)}`);
      continue;
    }
    if (removePath(dir)) {
      removed.push(relFromRoot(dir));
    }
  }

  return removed;
}
