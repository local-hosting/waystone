#!/usr/bin/env node
/**
 * Download + ingest Statistics Canada province/territory boundaries.
 */

import { downloadCanadaProvinces } from '../adapters/canada/download-provinces.js';
import { ingestCanadaProvinces } from '../adapters/canada/ingest-provinces.js';
import { printSuccess } from '../src/pipeline/log.js';

async function main(): Promise<void> {
  const force = process.argv.includes('--force');
  const downloadOnly = process.argv.includes('--download-only');
  const ingestOnly = process.argv.includes('--ingest-only');

  if (!ingestOnly) {
    await downloadCanadaProvinces({ force });
  }

  if (!downloadOnly) {
    const count = await ingestCanadaProvinces({ forceDownload: force });
    printSuccess('canada-pr sync done', `${count.toLocaleString()} provinces ingested`);
    return;
  }

  printSuccess('canada-pr download done', 'yarn sync:canada-pr');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
