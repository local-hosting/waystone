/**
 * Load flat ZIP demographics from ingest — canonical `census/zips.json`, legacy `census/acs/*.json` fallback.
 */

import * as fs from 'fs';
import * as path from 'node:path';
import { readJson, writeJson } from '../fs/io.js';
import { CENSUS_ACS_DIR, CENSUS_ZIPS_PATH } from '../repo-paths.js';

export type ZipDemographicRow = Record<string, unknown>;

function isZipKey(key: string): boolean {
  return !key.startsWith('_');
}

/** Merge legacy DMA bundle files into one ZIP-keyed map (first wins). */
export function loadLegacyAcsBundles(): Record<string, ZipDemographicRow> {
  const merged: Record<string, ZipDemographicRow> = {};
  if (!fs.existsSync(CENSUS_ACS_DIR)) return merged;

  for (const file of fs.readdirSync(CENSUS_ACS_DIR).sort()) {
    if (!file.endsWith('.json') || file === 'index.json') continue;
    const data = readJson<Record<string, ZipDemographicRow>>(path.join(CENSUS_ACS_DIR, file));
    for (const [zip, row] of Object.entries(data)) {
      if (!isZipKey(zip) || merged[zip]) continue;
      merged[zip] = row;
    }
  }
  return merged;
}

export function loadCensusZipDemographics(): Record<string, ZipDemographicRow> {
  if (fs.existsSync(CENSUS_ZIPS_PATH)) {
    const data = readJson<Record<string, ZipDemographicRow>>(CENSUS_ZIPS_PATH);
    const rows: Record<string, ZipDemographicRow> = {};
    for (const [zip, row] of Object.entries(data)) {
      if (isZipKey(zip)) rows[zip] = row;
    }
    return rows;
  }
  return loadLegacyAcsBundles();
}

export function countCensusZipRows(): number {
  return Object.keys(loadCensusZipDemographics()).length;
}

export function consolidateLegacyZipDemographics(): boolean {
  if (fs.existsSync(CENSUS_ZIPS_PATH)) return false;
  const legacy = loadLegacyAcsBundles();
  if (Object.keys(legacy).length === 0) return false;
  writeJson(CENSUS_ZIPS_PATH, legacy);
  return true;
}

export function zipToH3FromIndex(index: Record<string, string[]>): Map<string, string> {
  const map = new Map<string, string>();
  for (const [cell, zips] of Object.entries(index)) {
    for (const z of zips) {
      const digits = String(z).replace(/\D/g, '').slice(0, 5).padStart(5, '0');
      if (/^\d{5}$/.test(digits) && !map.has(digits)) map.set(digits, cell);
    }
  }
  return map;
}
