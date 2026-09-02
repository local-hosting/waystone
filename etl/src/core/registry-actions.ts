/**
 * Registry command implementations — delegate to legacy adapters and export pipeline.
 */

import type { AdapterPhaseContext } from '../types/adapter-lifecycle.js';
import { runAdapterPhase } from '../ingest/registry.js';
import { resolveCompileIds } from '../compiles/definitions.js';
import type { LayerId, MarketSchemeId, SourceId } from './registry.js';
import { LAYERS, SOURCES, getLayer, getSource } from './registry.js';

export type SourcePhase = 'fetch' | 'build' | 'verify';

function legacyAdapterForSource(sourceId: SourceId): 'census' | 'canada' {
  return getSource(sourceId).legacyAdapterId;
}

export async function runSourcePhase(
  sourceId: SourceId,
  phase: SourcePhase,
  ctx: AdapterPhaseContext = {}
): Promise<void> {
  const legacyId = legacyAdapterForSource(sourceId);

  if (legacyId === 'canada') {
    if (phase === 'fetch') {
      const { downloadCanadaProvinces } = await import('../../adapters/canada/download-provinces.js');
      const { downloadCanadaCsd } = await import('../../adapters/canada/download.js');
      await downloadCanadaProvinces({ force: ctx.force });
      await downloadCanadaCsd({ force: ctx.force });
      return;
    }
    const { ingestCanadaProvinces } = await import('../../adapters/canada/ingest-provinces.js');
    const { ingestCanadaPlaces } = await import('../../adapters/canada/ingest-places.js');
    await ingestCanadaProvinces();
    await ingestCanadaPlaces();
    return;
  }

  const adapterPhase = phase === 'fetch' ? 'stage' : 'build';
  await runAdapterPhase('census', adapterPhase, {
    ...ctx,
    fetch: phase === 'fetch' || (phase === 'build' && ctx.fetch === true),
  });
}

export async function runCrosswalkBuild(): Promise<void> {
  const { runCompile, listCompileTargets } = await import('../pipeline/run.js');
  const crosswalk = listCompileTargets().find((target) => target.id === 'crosswalk');
  if (!crosswalk) {
    await runCompile(resolveCompileIds('crosswalk') as string[]);
    return;
  }
  await runCompile(['crosswalk']);
}

export async function runLayerBuild(
  layerId: LayerId,
  options: { scheme?: MarketSchemeId; fetch?: boolean } = {}
): Promise<void> {
  const layer = getLayer(layerId);

  if (layerId === 'market') {
    const scheme = options.scheme ?? layer.schemes?.[0]?.id;
    if (scheme !== 'dma') {
      throw new Error(`layer build market: unknown scheme "${options.scheme ?? ''}" — known: dma`);
    }
    await runAdapterPhase('nielsen', 'build', { fetch: options.fetch === true });
    return;
  }

  for (const sourceId of layer.sources) {
    await runSourcePhase(sourceId, options.fetch ? 'build' : 'verify', { fetch: options.fetch });
  }
}

export async function runLayerPublish(layerId?: LayerId): Promise<void> {
  const { runShapesCdn } = await import('../etl/core/publish/export-globe.js');
  if (!layerId) {
    await runShapesCdn({});
    return;
  }

  const layer = getLayer(layerId);
  if (layerId === 'state') {
    const { runShapesCdnPartial, parseGlobePartialStep } = await import('../etl/core/publish/export-globe-partial.js');
    await runShapesCdnPartial({ step: parseGlobePartialStep('states')! });
    return;
  }
  if (layerId === 'cell') {
    const { runShapesCdnPartial, parseGlobePartialStep } = await import('../etl/core/publish/export-globe-partial.js');
    await runShapesCdnPartial({ step: parseGlobePartialStep('cell-layers')! });
    return;
  }

  await runShapesCdn({
    canadaOnly: layerId === 'province' || (layer.sources.length === 1 && layer.sources[0] === 'ca-statcan'),
    includeMarkets: layerId === 'market',
    skipUs: layer.sources.every((id) => id === 'ca-statcan'),
  });
}

async function runNodeTool(scriptRel: string, extraArgs: string[] = []): Promise<void> {
  const { spawn } = await import('node:child_process');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const script = path.join(repoRoot, scriptRel);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', script, ...extraArgs], {
      stdio: 'inherit',
      cwd: repoRoot,
    });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${scriptRel} exited ${code}`))));
  });
}

export async function runShapesVerify(options: { publish?: boolean } = {}): Promise<void> {
  await runNodeTool('etl/tool/verify-data.mjs');
  if (options.publish) {
    await runNodeTool('etl/tool/verify-dist-for-deploy.mjs', ['--strict']);
  }
}

export async function runShapesClean(
  target: 'sources' | 'crosswalk' | 'publish' | 'all' = 'all'
): Promise<void> {
  if (target === 'sources' || target === 'all') {
    await runAdapterPhase('census', 'clean', {});
    await runAdapterPhase('nielsen', 'clean', {});
  }
  if (target === 'crosswalk' || target === 'all') {
    const { spawn } = await import('node:child_process');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
    const cleanScript = path.join(repoRoot, 'etl/tool/clean-data.sh');
    await new Promise<void>((resolve, reject) => {
      const child = spawn('bash', [cleanScript, 'compile'], { stdio: 'inherit', cwd: repoRoot });
      child.on('error', reject);
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`clean compile exited ${code}`))));
    });
  }
  if (target === 'publish' || target === 'all') {
    const { shapesPublishPath } = await import('../pipeline/workspace/data-home.js');
    const fs = await import('node:fs');
    const publishPath = shapesPublishPath();
    if (fs.existsSync(publishPath)) {
      fs.rmSync(publishPath, { recursive: true, force: true });
    }
  }
}

export function printRegistryStatus(): void {
  console.log('sources:');
  for (const source of SOURCES) {
    console.log(`  ${source.id} (${source.label}) → adapter ${source.legacyAdapterId}`);
  }
  console.log('layers:');
  for (const layer of LAYERS) {
    const schemes = layer.schemes?.map((s) => s.id).join(', ') ?? '—';
    const crosswalk = layer.needsCrosswalk ? ' +crosswalk' : '';
    console.log(`  ${layer.id} ← ${layer.sources.join(', ')} schemes=${schemes}${crosswalk}`);
  }
}
