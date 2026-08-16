/**
 * Download Census TIGER/Line shapefile ZIPs into adapters/census/staging/tiger/.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../paths.js';
import { ensureDir } from '../../../host/fs/io.js';
import { downloadUrlToFile } from '../../../host/fs/download.js';
import { formatBytes } from '../../../host/pipeline/log.js';
import { printSectionBox } from '../../../host/pipeline/section-box.js';
import { c } from '../../../host/pipeline/terminal-color.js';
import { US_STATE_FIPS } from './place-states.js';

export const DEFAULT_TIGER_YEAR = process.env.CENSUS_TIGER_YEAR ?? '2024';

export type TigerLayer = 'zcta' | 'tract' | 'place' | 'county' | 'state';

export type DownloadTigerZipOptions = {
  layer: TigerLayer;
  year?: string;
  /** Required for tract — 2-digit state FIPS (e.g. 48 = TX). */
  stateFips?: string;
  force?: boolean;
  destDir?: string;
};

export type DownloadTigerZipResult = {
  path: string;
  bytes: number;
  skipped: boolean;
  url: string;
};

export function tigerZipUrl(
  layer: TigerLayer,
  year: string = DEFAULT_TIGER_YEAR,
  stateFips?: string
): string {
  if (layer === 'zcta') {
    return `https://www2.census.gov/geo/tiger/TIGER${year}/ZCTA520/tl_${year}_us_zcta520.zip`;
  }
  if (layer === 'county') {
    return `https://www2.census.gov/geo/tiger/TIGER${year}/COUNTY/tl_${year}_us_county.zip`;
  }
  if (layer === 'state') {
    return `https://www2.census.gov/geo/tiger/TIGER${year}/STATE/tl_${year}_us_state.zip`;
  }
  if (!stateFips?.trim()) {
    throw new Error(
      `${layer} download requires --state <FIPS> (e.g. 48 for TX) — Census publishes per state, not one national zip`
    );
  }
  const fp = stateFips.trim().padStart(2, '0');
  if (layer === 'place') {
    return `https://www2.census.gov/geo/tiger/TIGER${year}/PLACE/tl_${year}_${fp}_place.zip`;
  }
  return `https://www2.census.gov/geo/tiger/TIGER${year}/TRACT/tl_${year}_${fp}_tract.zip`;
}

export function tigerZipFilename(
  layer: TigerLayer,
  year: string = DEFAULT_TIGER_YEAR,
  stateFips?: string
): string {
  if (layer === 'zcta') return `tl_${year}_us_zcta520.zip`;
  if (layer === 'county') return `tl_${year}_us_county.zip`;
  if (layer === 'state') return `tl_${year}_us_state.zip`;
  const fp = stateFips!.trim().padStart(2, '0');
  if (layer === 'place') return `tl_${year}_${fp}_place.zip`;
  return `tl_${year}_${fp}_tract.zip`;
}

export async function downloadTigerZip(
  options: DownloadTigerZipOptions
): Promise<DownloadTigerZipResult> {
  const year = options.year ?? DEFAULT_TIGER_YEAR;
  const destDir = options.destDir ?? censusAdapterPaths.tiger;
  const url = tigerZipUrl(options.layer, year, options.stateFips);
  const filename = tigerZipFilename(options.layer, year, options.stateFips);
  const destPath = path.join(destDir, filename);

  ensureDir(destDir);

  if (!options.force && fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    const bytes = fs.statSync(destPath).size;
    console.log(`  ${c.dim('skip')}  ${filename} already present (${formatBytes(bytes)})`);
    return { path: destPath, bytes, skipped: true, url };
  }

  const { bytes } = await downloadUrlToFile(url, destPath, { label: filename });

  return { path: destPath, bytes, skipped: false, url };
}

export async function downloadTigerZcta(
  options: Omit<DownloadTigerZipOptions, 'layer'> = {}
): Promise<DownloadTigerZipResult> {
  printSectionBox('Census TIGER', 'download tiger-zcta (national ZCTA520)');
  return downloadTigerZip({ ...options, layer: 'zcta' });
}

export async function downloadTigerCounty(
  options: Omit<DownloadTigerZipOptions, 'layer'> = {}
): Promise<DownloadTigerZipResult> {
  printSectionBox('Census TIGER', 'download tiger-county (national county boundaries)');
  return downloadTigerZip({ ...options, layer: 'county' });
}

export async function downloadTigerState(
  options: DownloadTigerZipOptions = {}
): Promise<{ destPath: string; bytes: number }> {
  printSectionBox('Census TIGER', 'download tiger-state (national state boundaries)');
  return downloadTigerZip({ ...options, layer: 'state' });
}

export async function downloadTigerTract(
  options: Omit<DownloadTigerZipOptions, 'layer'> & { stateFips: string }
): Promise<DownloadTigerZipResult> {
  printSectionBox(
    'Census TIGER',
    `download tiger-tract (state ${options.stateFips.padStart(2, '0')})`
  );
  return downloadTigerZip({ ...options, layer: 'tract' });
}

export async function downloadTigerPlace(
  options: Omit<DownloadTigerZipOptions, 'layer'> & { stateFips: string }
): Promise<DownloadTigerZipResult> {
  printSectionBox(
    'Census TIGER',
    `download tiger-place (state ${options.stateFips.padStart(2, '0')})`
  );
  return downloadTigerZip({ ...options, layer: 'place' });
}

export async function downloadTigerPlaces(options: {
  stateFips?: string;
  all?: boolean;
  force?: boolean;
  year?: string;
  destDir?: string;
} = {}): Promise<DownloadTigerZipResult[]> {
  const fipsList = options.all
    ? US_STATE_FIPS
    : options.stateFips
      ? [options.stateFips.trim().padStart(2, '0')]
      : [];
  if (fipsList.length === 0) {
    throw new Error('place download requires --state <fips> or --all');
  }

  printSectionBox('Census TIGER', `download tiger-place (${fipsList.length} states)`);
  const results: DownloadTigerZipResult[] = [];
  for (const stateFips of fipsList) {
    results.push(
      await downloadTigerZip({
        layer: 'place',
        stateFips,
        force: options.force,
        year: options.year,
        destDir: options.destDir,
      })
    );
  }
  return results;
}

