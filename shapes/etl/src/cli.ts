#!/usr/bin/env node
/** Shape build CLI — ingest TIGER, export GeoJSON to dist/. Lockers: pipelines/fieldwise-feeds */

import { runCli } from './cli/program.js';

async function main(): Promise<void> {
  await runCli();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
