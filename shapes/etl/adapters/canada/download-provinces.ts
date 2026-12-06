/**
 * Download Statistics Canada 2021 province/territory (PR) boundaries from MapServer.
 */

import * as fs from 'fs';
import type { FeatureCollection } from '@local-hosting/waystone/core';
import { canadaAdapterPaths } from './paths.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { formatBytes } from '../../src/pipeline/log.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';

/** StatCan 2021 cartographic boundary file — provinces and territories layer. */
export const DEFAULT_CANADA_PR_MAPSERVER_LAYER =
  process.env.CANADA_PR_MAPSERVER_URL ??
  'https://geo.statcan.gc.ca/geo_wa/rest/services/2021/Cartographic_boundary_files/MapServer/0';

export type DownloadCanadaProvincesOptions = {
  force?: boolean;
  url?: string;
  destPath?: string;
};

const PR_MAPSERVER_MAX_OFFSET = process.env.CANADA_PR_MAPSERVER_MAX_OFFSET ?? '0.01';

async function fetchAllProvinceFeatures(layerUrl: string): Promise<FeatureCollection['features']> {
  const query = new URL(`${layerUrl.replace(/\/$/, '')}/query`);
  query.searchParams.set('where', '1=1');
  query.searchParams.set('outFields', 'PRUID,PRENAME,PRNAME');
  query.searchParams.set('returnGeometry', 'true');
  query.searchParams.set('outSR', '4326');
  query.searchParams.set('maxAllowableOffset', PR_MAPSERVER_MAX_OFFSET);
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

export async function downloadCanadaProvinces(
  options: DownloadCanadaProvincesOptions = {}
): Promise<{ path: string; bytes: number; skipped: boolean; url: string }> {
  const layerUrl = options.url ?? DEFAULT_CANADA_PR_MAPSERVER_LAYER;
  const destPath = options.destPath ?? canadaAdapterPaths.provincesGeoJson;

  ensureDir(canadaAdapterPaths.staging);

  if (!options.force && fs.existsSync(destPath)) {
    const bytes = fs.statSync(destPath).size;
    if (bytes > 1_000) {
      printSectionBox('Canada PR', 'download skipped — file exists');
      console.log(`  ${c.dim('path')}  ${destPath}`);
      console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
      return { path: destPath, bytes, skipped: true, url: layerUrl };
    }
    fs.unlinkSync(destPath);
  }

  printSectionBox('Canada PR', 'download province/territory boundaries');
  console.log(`  ${c.dim('dest')}  ${destPath}`);
  console.log(`  ${c.dim('layer')}  ${layerUrl}`);

  const features = await fetchAllProvinceFeatures(layerUrl);
  if (features.length === 0) {
    throw new Error('MapServer returned no province features');
  }
  writeJson(destPath, { type: 'FeatureCollection', features });

  const bytes = fs.statSync(destPath).size;
  console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
  return { path: destPath, bytes, skipped: false, url: layerUrl };
}
