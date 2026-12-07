import { describe, expect, it } from 'vitest';
import {
  INGEST_SOURCES,
  INGEST_SOURCE_ORDER,
  listIngestSources,
} from '../../../src/ingest/registry.js';
import { censusAdapter } from '../../../adapters/census/index.js';
import { nielsenAdapter } from '../../../adapters/nielsen/index.js';

describe('ingest registry', () => {
  it('registers census → nielsen in order', () => {
    expect(INGEST_SOURCE_ORDER).toEqual(['census', 'nielsen']);
    expect(listIngestSources()).toEqual(['census', 'nielsen']);
  });

  it('exposes adapter metadata', () => {
    expect(INGEST_SOURCES.map((s) => s.id)).toEqual(['census', 'nielsen']);
    expect(censusAdapter.id).toBe('census');
    expect(nielsenAdapter.id).toBe('nielsen');
  });
});
