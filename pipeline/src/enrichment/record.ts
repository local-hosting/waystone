import * as fs from 'fs';
import * as path from 'path';
import { writeJsonFile } from '../ingest/io.js';
import type {
  EnrichmentRecordEnvelopeV1,
  EnrichmentRecordKind,
  EnrichmentVendorId,
} from './types.js';

export function enrichmentRecordPath(
  dataRoot: string,
  vendor: EnrichmentVendorId,
  kind: EnrichmentRecordKind,
  key: string
): string {
  const safeKey = key.replace(/[^a-zA-Z0-9._-]+/g, '_');
  return path.join(dataRoot, vendor, kind, `${safeKey}.json`);
}

export function writeEnrichmentRecord(
  dataRoot: string,
  input: Omit<EnrichmentRecordEnvelopeV1, 'version' | 'fetchedAt'>
): string {
  const filePath = enrichmentRecordPath(dataRoot, input.vendor, input.kind, input.key);
  const envelope: EnrichmentRecordEnvelopeV1 = {
    version: 1,
    fetchedAt: new Date().toISOString(),
    ...input,
  };
  writeJsonFile(filePath, envelope);
  return filePath;
}

export function readEnrichmentRecords(
  dataRoot: string,
  vendor?: EnrichmentVendorId,
  kind?: EnrichmentRecordKind
): EnrichmentRecordEnvelopeV1[] {
  const root = vendor ? path.join(dataRoot, vendor) : dataRoot;
  if (!fs.existsSync(root)) return [];

  const records: EnrichmentRecordEnvelopeV1[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!kind || entry.name === kind) walk(full);
        continue;
      }
      if (!entry.name.endsWith('.json')) continue;
      records.push(JSON.parse(fs.readFileSync(full, 'utf8')) as EnrichmentRecordEnvelopeV1);
    }
  };
  walk(root);
  return records;
}
