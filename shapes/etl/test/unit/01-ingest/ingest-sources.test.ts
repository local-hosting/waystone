import { describe, expect, it } from 'vitest';
import { INGEST_SOURCE_ORDER } from '../../../src/types/ingest-adapter.js';

describe('ingest sources', () => {
  it('defines census → nielsen ingest order', () => {
    expect(INGEST_SOURCE_ORDER).toEqual(['census', 'nielsen']);
  });
});
