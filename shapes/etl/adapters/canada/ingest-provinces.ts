/**
 * Statistics Canada PR boundaries → states/all.json (mirrors US states/all.json).
 */

import * as fs from 'fs';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { roundGeometry } from '@local-hosting/waystone/core';
import { relFromRoot } from '../../src/adapters/root.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';
import { canadaAdapterPaths } from './paths.js';
import { provinceCodeFromPruid, provinceNameFromCode } from './provinces.js';
import { downloadCanadaProvinces } from './download-provinces.js';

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
    const pruid = pickString(props, 'PRUID', 'PRUID21');
    const stateCode = pruid ? provinceCodeFromPruid(pruid) : null;
    if (!stateCode) continue;

    const name =
      pickString(props, 'PRENAME', 'PRNAME', 'PRENAMEE', 'PRNAMEE', 'NAME') ??
      provinceNameFromCode(stateCode);

    features.push({
      type: 'Feature',
      id: stateCode,
      properties: {
        pruid,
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
  const geoJsonPath = canadaAdapterPaths.provincesGeoJson;
  if (fs.existsSync(geoJsonPath)) {
    const raw = JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
    if (raw?.type === 'FeatureCollection' && Array.isArray(raw.features)) {
      return raw;
    }
  }

  await downloadCanadaProvinces({ force: false });
  if (!fs.existsSync(geoJsonPath)) {
    throw new Error('Missing PR source — run: yarn shapes sync canada-pr');
  }
  return JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
}

export type IngestCanadaProvincesOptions = {
  forceDownload?: boolean;
};

export async function ingestCanadaProvinces(
  options: IngestCanadaProvincesOptions = {}
): Promise<number> {
  printSectionBox('Canada PR', 'ingest province/territory boundaries → GeoJSON');
  console.log(`  ${c.dim('input')}   ${canadaAdapterPaths.provincesGeoJson}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(canadaAdapterPaths.statesAll)}`);

  if (options.forceDownload) {
    await downloadCanadaProvinces({ force: true });
  }

  ensureDir(canadaAdapterPaths.states);

  const raw = await readSourceFeatureCollection();
  const optimized = optimizeFeatureCollection(raw);
  writeJson(canadaAdapterPaths.statesAll, optimized);

  printSuccess(
    'Canada PR ingest done',
    `${optimized.features.length.toLocaleString()} provinces/territories`
  );
  return optimized.features.length;
}
