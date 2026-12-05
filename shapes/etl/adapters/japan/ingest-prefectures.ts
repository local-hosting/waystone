/**
 * Esri JPN prefecture boundaries → states/all.json (admin-1, mirrors Canada PR ingest).
 */

import * as fs from 'fs';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { roundGeometry } from '@local-hosting/waystone/core';
import { relFromRoot } from '../../src/adapters/root.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';
import { japanAdapterPaths } from './paths.js';
import { normalizeJapanPrefectureCode, prefectureNameFromCode } from './prefectures.js';
import { downloadJapanPrefectures } from './download-prefectures.js';

const GEO_PRECISION = 5;

function pickString(props: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = props[key];
    if (value != null && String(value).trim() !== '') return String(value).trim();
  }
  return undefined;
}

function optimizeFeatureCollection(raw: FeatureCollection): FeatureCollection<Polygon | MultiPolygon> {
  const features: Feature<Polygon | MultiPolygon>[] = [];

  for (const feature of raw.features) {
    const geometry = feature.geometry;
    if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue;

    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const ken = pickString(props, 'KEN', 'KEY_CODE');
    const stateCode = ken ? normalizeJapanPrefectureCode(ken) : null;
    if (!stateCode) continue;

    const name =
      pickString(props, 'NAME_1', 'NAME', 'KEN_NAME') ?? prefectureNameFromCode(stateCode);

    features.push({
      type: 'Feature',
      id: stateCode,
      properties: {
        ken,
        stateCode,
        name,
      },
      geometry: roundGeometry(geometry, GEO_PRECISION) as Polygon | MultiPolygon,
    });
  }

  features.sort((left, right) =>
    String(left.properties?.stateCode ?? '').localeCompare(String(right.properties?.stateCode ?? ''))
  );

  return { type: 'FeatureCollection', features };
}

async function readSourceFeatureCollection(): Promise<FeatureCollection> {
  const geoJsonPath = japanAdapterPaths.prefecturesGeoJson;
  if (fs.existsSync(geoJsonPath)) {
    const raw = JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
    if (raw?.type === 'FeatureCollection' && Array.isArray(raw.features)) {
      return raw;
    }
  }

  await downloadJapanPrefectures({ force: false });
  if (!fs.existsSync(geoJsonPath)) {
    throw new Error('Missing Japan prefecture source — run: yarn shapes sync japan-prefectures');
  }
  return JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
}

export type IngestJapanPrefecturesOptions = {
  forceDownload?: boolean;
};

export async function ingestJapanPrefectures(
  options: IngestJapanPrefecturesOptions = {}
): Promise<number> {
  printSectionBox('Japan prefectures', 'ingest prefecture boundaries → GeoJSON');
  console.log(`  ${c.dim('input')}   ${japanAdapterPaths.prefecturesGeoJson}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(japanAdapterPaths.statesAll)}`);

  if (options.forceDownload) {
    await downloadJapanPrefectures({ force: true });
  }

  ensureDir(japanAdapterPaths.states);

  const raw = await readSourceFeatureCollection();
  const optimized = optimizeFeatureCollection(raw);
  writeJson(japanAdapterPaths.statesAll, optimized);

  printSuccess(
    'Japan prefectures ingest done',
    `${optimized.features.length.toLocaleString()} prefectures`
  );
  return optimized.features.length;
}
