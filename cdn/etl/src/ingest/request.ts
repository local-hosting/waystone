import { INGEST_SOURCES as INGEST_SOURCE_DEFS } from './registry.js';
import type { IngestSourceId } from '../types/ingest-adapter.js';

export { INGEST_SOURCE_DEFS as INGEST_SOURCES };

export type IngestRequest = {
  sources: IngestSourceId[];
  passthrough: string[];
};

const INGEST_ALIASES: Record<string, IngestSourceId> = {
  census: 'census',
  nielsen: 'nielsen',
  crosswalk: 'census',
  'crosswalk-build': 'census',
  geo: 'census',
  platform: 'census',
};

export function ingestSourcesOrdered(options?: { defaultOnly?: boolean }): IngestSourceId[] {
  const sources = INGEST_SOURCE_DEFS.filter((s) => !options?.defaultOnly || s.defaultIngest);
  return sources.map((s) => s.id);
}

export function resolveIngestRequest(
  arg: string | undefined,
  passthrough: string[] = []
): IngestRequest {
  if (!arg) {
    return { sources: ingestSourcesOrdered({ defaultOnly: true }), passthrough };
  }
  if (arg === 'all') {
    return {
      sources: ingestSourcesOrdered({ defaultOnly: true }),
      passthrough: passthrough.includes('--optional-tiger')
        ? passthrough
        : [...passthrough, '--optional-tiger'],
    };
  }
  const mapped = INGEST_ALIASES[arg];
  if (mapped) {
    return {
      sources: [mapped],
      passthrough,
    };
  }
  return { sources: [arg as IngestSourceId], passthrough };
}

export function resolveIngestSourceIds(arg: string | undefined): IngestSourceId[] {
  return resolveIngestRequest(arg).sources;
}
