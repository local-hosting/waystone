import type { IngestContext, IngestSourceId } from '../types/ingest-adapter.js';
import type { AdapterPhase, AdapterPhaseContext } from '../types/adapter-lifecycle.js';
import { censusAdapter } from '../../adapters/census/index.js';
import { nielsenAdapter } from '../../adapters/nielsen/index.js';
import { fccAdapter } from '../../adapters/fcc/index.js';
import { enrichmentAdapter } from '../../adapters/enrichment/index.js';
import type { IngestSourceAdapter } from './ingest-adapter.js';

export class IngestAdapterRegistry {
  private readonly byId = new Map<IngestSourceId, IngestSourceAdapter>();
  private readonly ordered: IngestSourceAdapter[] = [];

  register(...adapters: IngestSourceAdapter[]): this {
    for (const adapter of adapters) {
      if (this.byId.has(adapter.id)) {
        throw new Error(`ingest: duplicate adapter "${adapter.id}"`);
      }
      this.byId.set(adapter.id, adapter);
      this.ordered.push(adapter);
    }
    return this;
  }

  get(sourceId: IngestSourceId): IngestSourceAdapter {
    const adapter = this.byId.get(sourceId);
    if (!adapter) {
      throw new Error(
        `ingest: unknown source "${sourceId}". Known: ${this.listIds().join(', ')}`
      );
    }
    return adapter;
  }

  list(): IngestSourceAdapter[] {
    return [...this.ordered];
  }

  listIds(): IngestSourceId[] {
    return this.ordered.map((adapter) => adapter.id);
  }

  async run(sourceId: IngestSourceId, ctx: IngestContext = {}): Promise<void> {
    await this.get(sourceId).ingest(ctx);
  }

  async runMany(
    sourceIds: IngestSourceId[],
    ctx: IngestContext = {}
  ): Promise<{ sources: IngestSourceId[] }> {
    const ordered = this.listIds().filter((id) => sourceIds.includes(id));
    const extras = sourceIds.filter((id) => !this.listIds().includes(id));
    if (extras.length > 0) {
      throw new Error(`ingest: unknown source(s): ${extras.join(', ')}`);
    }

    for (const sourceId of ordered) {
      await this.run(sourceId, ctx);
    }

    return { sources: ordered };
  }

  async runPhase(
    sourceId: IngestSourceId,
    phase: AdapterPhase,
    ctx: AdapterPhaseContext = {}
  ): Promise<void> {
    await this.get(sourceId).runPhase(phase, ctx);
  }

  async runPhaseMany(
    sourceIds: IngestSourceId[],
    phase: AdapterPhase,
    ctx: AdapterPhaseContext = {}
  ): Promise<{ sources: IngestSourceId[] }> {
    const ordered = this.listIds().filter((id) => sourceIds.includes(id));
    const extras = sourceIds.filter((id) => !this.listIds().includes(id));
    if (extras.length > 0) {
      throw new Error(`adapter: unknown source(s): ${extras.join(', ')}`);
    }

    for (const sourceId of ordered) {
      await this.runPhase(sourceId, phase, ctx);
    }

    return { sources: ordered };
  }
}

export const ingestAdapterRegistry = new IngestAdapterRegistry().register(
  censusAdapter,
  nielsenAdapter,
  fccAdapter,
  enrichmentAdapter
);

export const INGEST_SOURCES = ingestAdapterRegistry.list();

export const INGEST_SOURCE_ORDER = ingestAdapterRegistry.listIds();

export function getIngestAdapter(sourceId: IngestSourceId): IngestSourceAdapter {
  return ingestAdapterRegistry.get(sourceId);
}

export function listIngestSources(): IngestSourceId[] {
  return ingestAdapterRegistry.listIds();
}

export async function runIngest(
  sourceId: IngestSourceId,
  ctx: IngestContext = {}
): Promise<void> {
  await ingestAdapterRegistry.run(sourceId, ctx);
}

export async function runIngestForSources(
  sourceIds: IngestSourceId[],
  ctx: IngestContext = {}
): Promise<{ sources: IngestSourceId[] }> {
  return ingestAdapterRegistry.runMany(sourceIds, ctx);
}

export async function runAdapterPhase(
  sourceId: IngestSourceId,
  phase: AdapterPhase,
  ctx: AdapterPhaseContext = {}
): Promise<void> {
  await ingestAdapterRegistry.runPhase(sourceId, phase, ctx);
}

export async function runAdapterPhaseForSources(
  sourceIds: IngestSourceId[],
  phase: AdapterPhase,
  ctx: AdapterPhaseContext = {}
): Promise<{ sources: IngestSourceId[] }> {
  return ingestAdapterRegistry.runPhaseMany(sourceIds, phase, ctx);
}
