/**
 * Download ONS Countries (December 2023) boundaries from ArcGIS FeatureServer.
 */

import * as fs from 'fs';
import type { FeatureCollection } from '@local-hosting/waystone/core';
import { ukAdapterPaths } from './paths.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { formatBytes } from '../../src/pipeline/log.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';

export const DEFAULT_UK_NATIONS_MAPSERVER_LAYER =
  process.env.UK_NATIONS_MAPSERVER_URL ??
  'https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/Countries_December_2023_Boundaries_UK_BGC/FeatureServer/0';

export type DownloadUkNationsOptions = {
  force?: boolean;
  url?: string;
  destPath?: string;
};

async function fetchAllNationFeatures(layerUrl: string): Promise<FeatureCollection['features']> {
  const query = new URL(`${layerUrl.replace(/\/$/, '')}/query`);
  query.searchParams.set('where', '1=1');
  query.searchParams.set('outFields', 'CTRY23CD,CTRY23NM');
  query.searchParams.set('returnGeometry', 'true');
  query.searchParams.set('outSR', '4326');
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

export async function downloadUkNations(
  options: DownloadUkNationsOptions = {}
): Promise<{ path: string; bytes: number; skipped: boolean; url: string }> {
  const layerUrl = options.url ?? DEFAULT_UK_NATIONS_MAPSERVER_LAYER;
  const destPath = options.destPath ?? ukAdapterPaths.nationsGeoJson;

  ensureDir(ukAdapterPaths.staging);

  if (!options.force && fs.existsSync(destPath)) {
    const bytes = fs.statSync(destPath).size;
    if (bytes > 500) {
      printSectionBox('UK nations', 'download skipped — file exists');
      console.log(`  ${c.dim('path')}  ${destPath}`);
      console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
      return { path: destPath, bytes, skipped: true, url: layerUrl };
    }
    fs.unlinkSync(destPath);
  }

  printSectionBox('UK nations', 'download constituent country boundaries');
  console.log(`  ${c.dim('dest')}  ${destPath}`);
  console.log(`  ${c.dim('layer')}  ${layerUrl}`);

  const features = await fetchAllNationFeatures(layerUrl);
  if (features.length === 0) {
    throw new Error('MapServer returned no nation features');
  }
  writeJson(destPath, { type: 'FeatureCollection', features });

  const bytes = fs.statSync(destPath).size;
  console.log(`  ${c.dim('size')}  ${formatBytes(bytes)}`);
  return { path: destPath, bytes, skipped: false, url: layerUrl };
}
