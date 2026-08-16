import { describe, expect, it } from 'vitest';
import {
  resolveIngestRequest,
  resolveIngestSourceIds,
} from '../../../host/ingest/request.js';
import { INGEST_SOURCE_ORDER } from '../../../host/ingest/types.js';

describe('01-ingest sources', () => {
  it('defines census → nielsen → fcc → enrichment order', () => {
    expect(INGEST_SOURCE_ORDER).toEqual(['census', 'nielsen', 'fcc', 'enrichment']);
  });

  it('defaults to census + nielsen + fcc (enrichment is opt-in)', () => {
    expect(resolveIngestSourceIds(undefined)).toEqual(['census', 'nielsen', 'fcc']);
  });

  it('all adds optional TIGER check on census', () => {
    const req = resolveIngestRequest('all');
    expect(req.sources).toEqual(['census', 'nielsen', 'fcc']);
    expect(req.passthrough).toContain('--optional-tiger');
  });

  it('maps legacy ingest aliases to source folders', () => {
    expect(resolveIngestRequest('fcc').sources).toEqual(['fcc']);
    expect(resolveIngestRequest('demographics').sources).toEqual(['census']);
    expect(resolveIngestRequest('demographics').passthrough).toContain('--zips');
    expect(resolveIngestRequest('platform-geo').passthrough).toContain('--tiger');
    expect(resolveIngestRequest('georef').sources).toEqual(['census']);
    expect(resolveIngestRequest('enrichment').sources).toEqual(['enrichment']);
    expect(resolveIngestRequest('ratings').sources).toEqual(['enrichment']);
  });
});
