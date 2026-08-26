import { describe, expect, it } from 'vitest';
import {
  resolveIngestRequest,
  resolveIngestSourceIds,
} from '../../../src/ingest/request.js';
import { INGEST_SOURCE_ORDER } from '../../../src/ingest/types.js';

describe('01-ingest sources', () => {
  it('defines census → nielsen → fcc → enrichment ingest order', () => {
    expect(INGEST_SOURCE_ORDER).toEqual(['census', 'nielsen', 'fcc', 'enrichment']);
  });

  it('defaults to census + nielsen', () => {
    expect(resolveIngestSourceIds(undefined)).toEqual(['census', 'nielsen']);
  });

  it('all adds optional TIGER check on census', () => {
    const req = resolveIngestRequest('all');
    expect(req.sources).toEqual(['census', 'nielsen']);
    expect(req.passthrough).toContain('--optional-tiger');
  });

  it('maps legacy ingest aliases to source folders', () => {
    expect(resolveIngestRequest('demographics').sources).toEqual(['census']);
    expect(resolveIngestRequest('demographics').passthrough).toContain('--zips');
    expect(resolveIngestRequest('crosswalk-build').sources).toEqual(['census']);
  });
});
