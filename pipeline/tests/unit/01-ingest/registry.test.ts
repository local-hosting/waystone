import { describe, expect, it } from 'vitest';
import { IngestSourceAdapter } from '../../../src/ingest/ingest-adapter.js';
import {
  getIngestAdapter,
  IngestAdapterRegistry,
  INGEST_SOURCES,
  listIngestSources,
  runIngestForSources,
} from '../../../src/ingest/registry.js';
import { censusAdapter } from '../../../adapters/census/index.js';
import { INGEST_SOURCE_ORDER } from '../../../src/ingest/registry.js';

describe('ingest adapter registry', () => {
  it('registers census → nielsen → fcc → enrichment in order', () => {
    expect(INGEST_SOURCE_ORDER).toEqual(['census', 'nielsen', 'fcc', 'enrichment']);
    expect(listIngestSources()).toEqual(['census', 'nielsen', 'fcc', 'enrichment']);
  });

  it('exposes adapter metadata for each source', () => {
    expect(INGEST_SOURCES.map((s) => s.id)).toEqual(['census', 'nielsen', 'fcc', 'enrichment']);
    for (const adapter of INGEST_SOURCES) {
      expect(adapter).toBeInstanceOf(IngestSourceAdapter);
      expect(adapter.id).toBeTruthy();
      expect(adapter.description).toBeTruthy();
      expect(typeof adapter.ingest).toBe('function');
      expect(typeof adapter.runPhase).toBe('function');
    }
  });

  it('loads adapters by id', () => {
    expect(getIngestAdapter('census').id).toBe('census');
    expect(getIngestAdapter('nielsen').id).toBe('nielsen');
    expect(() => getIngestAdapter('unknown' as 'census')).toThrow(/unknown source/);
  });

  it('rejects unknown sources in runIngestForSources', async () => {
    await expect(runIngestForSources(['census', 'bogus' as 'census'], {})).rejects.toThrow(
      /unknown source/
    );
  });

  it('allows registering adapters on a fresh registry', () => {
    const registry = new IngestAdapterRegistry();
    registry.register(censusAdapter);
    expect(registry.listIds()).toEqual(['census']);
  });
});
