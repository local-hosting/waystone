import { georefConusCompileAdapter } from './us-geo-index/adapter.js';
import { platformGeoCompileAdapter } from './platform-geo/adapter.js';
import type { CompileStepId, StackContext } from '../pipeline/types.js';
import type { StackCompileAdapter, StackStepRunner } from './types.js';

/** GeoJSON / CDN compile stacks only — attribute lockers: pipelines/fieldwise-feeds */
export const STACK_COMPILE_ADAPTERS: StackCompileAdapter[] = [
  georefConusCompileAdapter,
  platformGeoCompileAdapter,
];

export const STACK_COMPILE_ADAPTER_ORDER = STACK_COMPILE_ADAPTERS.map((adapter) => adapter.stackId);

const ADAPTER_BY_ID = new Map(
  STACK_COMPILE_ADAPTERS.map((adapter) => [adapter.stackId, adapter] as const)
);

export function getStackCompileAdapter(stackId: string): StackCompileAdapter {
  const adapter = ADAPTER_BY_ID.get(stackId);
  if (!adapter) {
    throw new Error(
      `compile: unknown stack "${stackId}". Known: ${STACK_COMPILE_ADAPTER_ORDER.join(', ')}. Attribute lockers: pipelines/fieldwise-feeds`
    );
  }
  return adapter;
}

export function listStackCompileAdapters(): StackCompileAdapter[] {
  return [...STACK_COMPILE_ADAPTERS];
}

export function runStackCompileStep(
  stepId: CompileStepId,
  ctx: StackContext
): void | Promise<void> {
  const handler = getStackCompileAdapter(ctx.stackId).handlers[stepId];
  if (!handler) {
    throw new Error(`${stepId}: unsupported stack "${ctx.stackId}"`);
  }
  return handler(ctx);
}

function makeStepRunner(stepId: CompileStepId): StackStepRunner {
  return (ctx) => runStackCompileStep(stepId, ctx);
}

export const runExtract = makeStepRunner('extract');
export const runNormalize = makeStepRunner('normalize');
export const runCrosswalk = makeStepRunner('crosswalk');
export const runShard = makeStepRunner('shard');
export const runDerive = makeStepRunner('derive');
export const runValidate = makeStepRunner('validate');

export { buildGeorefConus } from '../georef/build-conus.js';
export {
  invertH3ToZips,
  rollupH3ToZips,
  zipToH3ParentCell,
  type H3ToZips,
} from '../georef/crosswalks.js';
export {
  resolveDmaSourceDir,
  resolveGeoLayerSourceDir,
} from './platform-geo/sources.js';
export {
  buildPlatformGeo,
  PLATFORM_GEO_MANIFEST_LOCKER,
  type PlatformGeoManifestV1,
} from './platform-geo/platform-geo.js';
export { buildPlatformH3 } from './platform-geo/platform-h3.js';
export { buildGeorefCrosswalks } from './us-geo-index/crosswalk.js';
export { buildGeorefShapes } from './us-geo-index/derive.js';
export {
  buildDmaShapesFromCounties,
  type CountyFeature,
} from '../georef/dma-shapes.js';
export { extractGeorefConus } from './us-geo-index/extract.js';
export { extractPlatformGeo } from './platform-geo/extract.js';
export { normalizeGeorefConus } from './us-geo-index/normalize.js';
