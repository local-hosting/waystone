import { geoIndexCompileAdapter } from './geo-index/adapter.js';
import { usGeoIndexCompileAdapter } from './us-geo-index/adapter.js';
import type { CompileStepId, CompileContext } from '../pipeline/types.js';
import type { CompileAdapter, CompileStepRunner } from './types.js';

/** GeoJSON / CDN compile targets — attribute layers: fieldwise-feeds */
export const COMPILE_ADAPTERS: CompileAdapter[] = [geoIndexCompileAdapter, usGeoIndexCompileAdapter];

export const COMPILE_ADAPTER_ORDER = COMPILE_ADAPTERS.map((adapter) => adapter.targetId);

const ADAPTER_BY_ID = new Map(
  COMPILE_ADAPTERS.map((adapter) => [adapter.targetId, adapter] as const)
);

export function getCompileAdapter(targetId: string): CompileAdapter {
  const adapter = ADAPTER_BY_ID.get(targetId);
  if (!adapter) {
    throw new Error(
      `compile: unknown compile target "${targetId}". Known: ${COMPILE_ADAPTER_ORDER.join(', ')}. Attribute layers: fieldwise-feeds`
    );
  }
  return adapter;
}

export function listCompileAdapters(): CompileAdapter[] {
  return [...COMPILE_ADAPTERS];
}

export function runAdapterCompileStep(
  stepId: CompileStepId,
  ctx: CompileContext
): void | Promise<void> {
  const handler = getCompileAdapter(ctx.targetId).handlers[stepId];
  if (!handler) {
    throw new Error(`${stepId}: unsupported compile target "${ctx.targetId}"`);
  }
  return handler(ctx);
}

function makeStepRunner(stepId: CompileStepId): CompileStepRunner {
  return (ctx) => runAdapterCompileStep(stepId, ctx);
}

export const runExtract = makeStepRunner('extract');
export const runNormalize = makeStepRunner('normalize');
export const runCrosswalk = makeStepRunner('crosswalk');
export const runShard = makeStepRunner('shard');
export const runDerive = makeStepRunner('derive');
export const runValidate = makeStepRunner('validate');

export { buildCrosswalkConus } from '../crosswalk/build-conus.js';
export {
  invertH3ToZips,
  rollupH3ToZips,
  zipToH3ParentCell,
  type H3ToZips,
} from '../crosswalk/crosswalks.js';
export { buildGeoIndexCrosswalks } from './geo-index/crosswalk.js';
export { buildUsCrosswalkTables } from './us-geo-index/crosswalk.js';
export { buildUsCrosswalkShapes } from './us-geo-index/derive.js';
export {
  buildDmaShapesFromCounties,
  type CountyFeature,
} from '../crosswalk/dma-shapes.js';
export { extractUsGeoIndex } from './us-geo-index/extract.js';
export { normalizeUsGeoIndex } from './us-geo-index/normalize.js';
