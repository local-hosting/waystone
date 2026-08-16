import type { AdapterCleanTarget, AdapterPhase, AdapterPhaseContext } from '../types/adapter-lifecycle.js';
import type { IngestSourceId } from '../types/ingest-adapter.js';
import { listIngestSources, runAdapterPhase, runAdapterPhaseForSources } from '../ingest/registry.js';
import { passthroughArgs } from './passthrough.js';

export type AdapterPhaseCliOptions = {
  fetch?: boolean;
  download?: boolean;
  force?: boolean;
  dryRun?: boolean;
  publish?: boolean;
  preview?: boolean;
  data?: boolean;
  staging?: boolean;
  deliver?: boolean;
  compile?: boolean;
  json?: boolean;
};

function resolveAdapterSources(source: string | undefined): IngestSourceId[] {
  if (!source || source === 'all') return listIngestSources();
  if (listIngestSources().includes(source as IngestSourceId)) {
    return [source as IngestSourceId];
  }
  throw new Error(
    `adapter: unknown source "${source}". Known: ${listIngestSources().join(', ')}, all`
  );
}

function cleanTargetsFromOptions(options: AdapterPhaseCliOptions): AdapterCleanTarget[] | 'all' | undefined {
  const targets: AdapterCleanTarget[] = [];
  if (options.data) targets.push('data');
  if (options.staging) targets.push('staging');
  if (options.compile) targets.push('compile');
  if (options.deliver) targets.push('deliver');
  return targets.length > 0 ? targets : undefined;
}

export function adapterPhaseContextFromOptions(
  options: AdapterPhaseCliOptions
): AdapterPhaseContext {
  return {
    fetch: options.fetch || options.download,
    passthrough: passthroughArgs().length ? passthroughArgs() : undefined,
    force: options.force,
    dryRun: options.dryRun,
    publish: options.publish,
    preview: options.preview,
    clean: cleanTargetsFromOptions(options),
  };
}

export async function runAdapterPhaseCommand(
  phase: AdapterPhase,
  source: string | undefined,
  options: AdapterPhaseCliOptions
): Promise<{ phase: AdapterPhase; sources: IngestSourceId[] }> {
  const sources = resolveAdapterSources(source);
  const ctx = adapterPhaseContextFromOptions(options);

  if (sources.length === 1) {
    await runAdapterPhase(sources[0], phase, ctx);
    return { phase, sources };
  }

  const result = await runAdapterPhaseForSources(sources, phase, ctx);
  return { phase, sources: result.sources };
}
