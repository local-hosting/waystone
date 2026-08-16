import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { readEnrichmentRecords, writeEnrichmentRecord } from '../../../host/enrichment/record.js';

describe('enrichment record', () => {
  it('writes and reads vendor envelopes', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'enrichment-'));
    writeEnrichmentRecord(tmp, {
      vendor: 'google-places',
      kind: 'ratings',
      key: 'ChIJ_test',
      payload: { rating: 4.2, dataSource: 'google-places' },
    });
    const records = readEnrichmentRecords(tmp, 'google-places', 'ratings');
    expect(records).toHaveLength(1);
    expect(records[0].version).toBe(1);
    expect(records[0].key).toBe('ChIJ_test');
  });
});
