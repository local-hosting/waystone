/**
 * Download Statistics Canada 2021 census subdivision (CSD) boundaries.
 *
 * Default source: StatCan ArcGIS MapServer (direct zip URLs on statcan.gc.ca 404).
 * Optional: CANADA_CSD_DOWNLOAD_URL or CANADA_CSD_SHAPEFILE for a local shapefile zip.
 */

import * as fs from 'fs';
import type { FeatureCollection } from '@local-hosting/waystone/core';
import { canadaAdapterPaths, resolveCanadaCsdGeoJsonPath } from './paths.js';
import { provincePruidFromCode } from './provinces.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { downloadUrlToFile } from '../../src/fs/download.js';
import { formatBytes } from '../../src/pipeline/log.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';

/** StatCan 2021 cartographic boundary file — census subdivisions layer. */
export const DEFAULT_CANADA_CSD_MAPSERVER_LAYER =
  process.env.CANADA_CSD_MAPSERVER_URL ??
  'https://geo.statcan.gc.ca/geo_wa/rest/services/2021/Cartographic_boundary_files/MapServer/9';

const OBJECT_ID_BATCH_SIZE = 25;
/** StatCan MapServer 500s on complex geometry unless simplified server-side. */
const CSD_MAPSERVER_MAX_OFFSET = process.env.CANADA_CSD_MAPSERVER_MAX_OFFSET ?? '0.005';

export type DownloadCanadaCsdOptions = {
  force?: boolean;
  /** Override MapServer layer URL or direct .zip download URL. */
  url?: string;
  destPath?: string;
  /** Limit download to one province code (e.g. qc). */
  province?: string;
};

function isZipUrl(url: string): boolean {
  return /\.zip(?:\?|$)/i.test(url);
}

function isZipFile(filePath: string): boolean {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(4);
    fs.readSync(fd, header, 0, 4, 0);
    return header[0] === 0x50 && header[1] === 0x4b;
  } finally {
    fs.closeSync(fd);
  }
}

async function fetchObjectIds(layerUrl: string, where: string): Promise<number[]> {
  const query = new URL(`${layerUrl.replace(/\/$/, '')}/query`);
  query.searchParams.set('where', where);
  query.searchParams.set('returnIdsOnly', 'true');
  query.searchParams.set('f', 'json');

  const response = await fetch(query);
  if (!response.ok) {
    throw new Error(`MapServer id query failed ${response.status} ${response.statusText}`);
  }

  const payload = (await response.json()) as { objectIds?: number[]; error?: { message?: string } };
  if (payload.error?.message) {
    throw new Error(`MapServer error: ${payload.error.message}`);
  }
  return payload.objectIds ?? [];
}

type FetchProgress = {
  total: number;
  report: (fetched: number, note?: string) => void;
};

async function fetchFeaturesByObjectIds(
  layerUrl: string,
  objectIds: number[],
  progress?: FetchProgress
): Promise<FeatureCollection['features']> {
  if (objectIds.length === 0) return [];
  if (objectIds.length === 1) {
    const features = await fetchFeaturesByObjectIdsWithFallback(layerUrl, objectIds);
    progress?.report(features.length);
    return features;
  }

  try {
    const features = await fetchFeaturesByObjectIdsWithFallback(layerUrl, objectIds);
    progress?.report(features.length);
    return features;
  } catch {
    progress?.report(0, `retrying batch of ${objectIds.length} (MapServer 500)…`);
    const midpoint = Math.ceil(objectIds.length / 2);
    const left = await fetchFeaturesByObjectIds(layerUrl, objectIds.slice(0, midpoint), progress);
    const right = await fetchFeaturesByObjectIds(layerUrl, objectIds.slice(midpoint), progress);
    return [...left, ...right];
  }
}

async function fetchFeaturesByObjectIdsOnce(
  layerUrl: string,
  objectIds: number[],
  maxAllowableOffset?: string
): Promise<FeatureCollection['features']> {
  const query = new URL(`${layerUrl.replace(/\/$/, '')}/query`);
  query.searchParams.set('objectIds', objectIds.join(','));
  query.searchParams.set('outFields', 'CSDUID,CSDNAME,PRUID');
  query.searchParams.set('returnGeometry', 'true');
  query.searchParams.set('outSR', '4326');
  if (maxAllowableOffset) {
    query.searchParams.set('maxAllowableOffset', maxAllowableOffset);
  }
  query.searchParams.set('f', 'geojson');

  const response = await fetch(query);
  if (!response.ok) {
    throw new Error(`MapServer feature query failed ${response.status} ${response.statusText}`);
  }

  const collection = (await response.json()) as FeatureCollection & { error?: { message?: string } };
  if (collection.error?.message) {
    throw new Error(`MapServer error: ${collection.error.message}`);
  }
  if (collection.type !== 'FeatureCollection' || !Array.isArray(collection.features)) {
    throw new Error('MapServer returned unexpected payload');
  }
  return collection.features;
}

async function fetchFeaturesByObjectIdsWithFallback(
  layerUrl: string,
  objectIds: number[]
): Promise<FeatureCollection['features']> {
  try {
    return await fetchFeaturesByObjectIdsOnce(layerUrl, objectIds);
  } catch {
    return await fetchFeaturesByObjectIdsOnce(layerUrl, objectIds, CSD_MAPSERVER_MAX_OFFSET);
  }
}

async function downloadCanadaCsdFromMapServer(options: {
  layerUrl: string;
  destPath: string;
  province?: string;
}): Promise<number> {
  const pruid = options.province ? provincePruidFromCode(options.province) : null;
  if (options.province && !pruid) {
    throw new Error(`Unknown province code "${options.province}"`);
  }

  const where = pruid ? `PRUID='${pruid}'` : '1=1';
  const objectIds = await fetchObjectIds(options.layerUrl, where);
  if (objectIds.length === 0) {
    throw new Error(`MapServer returned no features for where=${where}`);
  }

  let fetched = 0;
  const progress: FetchProgress = {
    total: objectIds.length,
    report(count, note) {
      if (count > 0) fetched += count;
      if (note) {
        process.stdout.write(`\n  ${c.dim('fetch')}   ${note}`);
      }
      process.stdout.write(
        `\r  ${c.dim('fetch')}   ${Math.min(fetched, objectIds.length).toLocaleString()} / ${objectIds.length.toLocaleString()} features…`
      );
    },
  };

  const features: FeatureCollection['features'] = [];
  for (let index = 0; index < objectIds.length; index += OBJECT_ID_BATCH_SIZE) {
    const batch = objectIds.slice(index, index + OBJECT_ID_BATCH_SIZE);
    const page = await fetchFeaturesByObjectIds(options.layerUrl, batch, progress);
    features.push(...page);
  }
  process.stdout.write('\n');

  const collection: FeatureCollection = { type: 'FeatureCollection', features };
  writeJson(options.destPath, collection);
  return fs.statSync(options.destPath).size;
}

async function downloadCanadaCsdZip(url: string, destPath: string): Promise<number> {
  const result = await downloadUrlToFile(url, destPath, { label: 'canada-csd', quiet: true });
  if (!isZipFile(destPath)) {
    fs.unlinkSync(destPath);
    throw new Error(
      'Downloaded file is not a zip (StatCan may have returned an HTML error page). ' +
        'Use the default MapServer source or set CANADA_CSD_SHAPEFILE to a local zip.'
    );
  }
  return result.bytes;
}

export async function downloadCanadaCsd(
  options: DownloadCanadaCsdOptions = {}
): Promise<{ path: string; bytes: number; skipped: boolean; url: string }> {
  const province = options.province?.trim().toLowerCase();
  const layerUrl = options.url && !isZipUrl(options.url) ? options.url : DEFAULT_CANADA_CSD_MAPSERVER_LAYER;
  const zipUrl = options.url && isZipUrl(options.url) ? options.url : process.env.CANADA_CSD_DOWNLOAD_URL;
  const destPath =
    options.destPath ??
    (zipUrl && !options.url ? canadaAdapterPaths.csdZip : resolveCanadaCsdGeoJsonPath(province));

  ensureDir(canadaAdapterPaths.staging);

  if (!options.force && fs.existsSync(destPath)) {
    const bytes = fs.statSync(destPath).size;
    const valid = destPath.endsWith('.zip') ? isZipFile(destPath) : bytes > 10_000;
    if (valid) {
      printSectionBox('Canada CSD', 'download skipped — file exists');
      console.log(`  ${c.dim('path')}  ${destPath}`);
      console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
      return { path: destPath, bytes, skipped: true, url: zipUrl ?? layerUrl };
    }
    fs.unlinkSync(destPath);
  }

  printSectionBox('Canada CSD', 'download census subdivision boundaries');
  console.log(`  ${c.dim('dest')}  ${destPath}`);

  let bytes: number;
  let sourceUrl: string;

  if (zipUrl && isZipUrl(zipUrl)) {
    sourceUrl = zipUrl;
    console.log(`  ${c.dim('url')}   ${sourceUrl}`);
    bytes = await downloadCanadaCsdZip(zipUrl, destPath);
  } else {
    sourceUrl = layerUrl;
    console.log(`  ${c.dim('source')} StatCan MapServer`);
    console.log(`  ${c.dim('layer')}  ${sourceUrl}`);
    if (province) {
      console.log(`  ${c.dim('filter')} province=${province}`);
    }
    console.log(`  ${c.dim('note')}   batches after ~1,200 can be slow (MapServer retries)`);
    bytes = await downloadCanadaCsdFromMapServer({ layerUrl: sourceUrl, destPath, province });
  }

  console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
  return { path: destPath, bytes, skipped: false, url: sourceUrl };
}
