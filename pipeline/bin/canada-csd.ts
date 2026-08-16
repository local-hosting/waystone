#!/usr/bin/env node
/**
 * Download + ingest Statistics Canada CSD boundaries (no full geo CLI / Trustbase boot).
 */

import { downloadCanadaCsd } from '../adapters/canada/download.js';
import { ingestCanadaPlaces } from '../adapters/canada/ingest-places.js';
import { printSuccess } from '../src/pipeline/log.js';

function readArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function main(): Promise<void> {
  const force = process.argv.includes('--force');
  const province = readArg('--province');
  const url = readArg('--url');
  const downloadOnly = process.argv.includes('--download-only');
  const ingestOnly = process.argv.includes('--ingest-only');

  if (!ingestOnly) {
    await downloadCanadaCsd({ force, url, province });
  }

  if (!downloadOnly) {
    const count = await ingestCanadaPlaces({ province });
    printSuccess('canada-csd sync done', `${count.toLocaleString()} places ingested`);
    return;
  }

  printSuccess('canada-csd download done', 'yarn sync:canada-csd:qc');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
