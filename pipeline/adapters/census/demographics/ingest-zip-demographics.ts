/**
 * Fetch Census ACS demographics into flat `adapters/census/data/zips.json`.
 *
 * ZIP list comes from the zip-h3 index (full run) or one Nielsen DMA (--market).
 */

import * as fs from 'fs';
import { allZipsFromIndex, zipsForDmaSlug } from '../../../host/census/dma-zips.js';
import {
  loadCensusZipDemographics,
  zipToH3FromIndex,
} from '../../../host/census/load-zip-demographics.js';
import { readJsonFile, writeJsonFile } from '../../../host/ingest/io.js';
import { censusAdapterPaths } from '../paths.js';
import { nielsenAdapterPaths } from '../../nielsen/paths.js';
import * as path from 'node:path';
import { fetchZipDemographicsBatch } from './fetch-zip-row.js';

const FETCH_CONCURRENCY = 8;
type H3ZipIndex = Record<string, string[]>;

export type IngestZipDemographicsOptions = {
  market?: string | null;
  all?: boolean;
};

function resolveTargetZips(
  options: IngestZipDemographicsOptions,
  index: H3ZipIndex,
  existing: Set<string>
): string[] {
  const { market, all } = options;
  let candidates: string[];
  if (market) {
    candidates = [...zipsForDmaSlug(market, index)].sort();
  } else {
    candidates = allZipsFromIndex(index);
  }
  if (all) return candidates;
  return candidates.filter((zip) => !existing.has(zip));
}

export async function ingestZipDemographics(
  options: IngestZipDemographicsOptions = {}
): Promise<{ zipCount: number; fetched: number }> {
  if (!fs.existsSync(censusAdapterPaths.zipH3Index)) {
    throw new Error(`Missing zip-h3 index: ${censusAdapterPaths.zipH3Index}`);
  }

  const index = readJsonFile<H3ZipIndex>(censusAdapterPaths.zipH3Index);
  const zipToH3 = zipToH3FromIndex(index);
  const existingRows = loadCensusZipDemographics();
  const existing = new Set(Object.keys(existingRows));

  const targets = resolveTargetZips(options, index, existing);
  if (targets.length === 0) {
    return { zipCount: existing.size, fetched: 0 };
  }

  if (options.market && !fs.existsSync(path.join(nielsenAdapterPaths.data, `${options.market}.json`))) {
    throw new Error(`Unknown DMA slug "${options.market}" — no file in adapters/nielsen/data/`);
  }

  const { rows: fetchedRows, fetched } = await fetchZipDemographicsBatch(
    targets,
    zipToH3,
    FETCH_CONCURRENCY
  );

  const merged = { ...existingRows, ...fetchedRows };
  writeJsonFile(censusAdapterPaths.zips, merged);

  return { zipCount: Object.keys(merged).length, fetched };
}
