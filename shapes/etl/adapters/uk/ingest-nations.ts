/**
 * ONS Countries boundaries → states/all.json (admin-1 nations, mirrors Canada ingest).
 */

import * as fs from 'fs';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { roundGeometry } from '@local-hosting/waystone/core';
import { relFromRoot } from '../../src/adapters/root.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';
import { ukAdapterPaths } from './paths.js';
import { nationCodeFromCtry23cd, nationNameFromCode } from './nations.js';
import { downloadUkNations } from './download-nations.js';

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
    const ctry23cd = pickString(props, 'CTRY23CD', 'CTRY23CD23');
    const stateCode = ctry23cd ? nationCodeFromCtry23cd(ctry23cd) : null;
    if (!stateCode) continue;

    const name = pickString(props, 'CTRY23NM', 'CTRY23NM23', 'NAME') ?? nationNameFromCode(stateCode);

    features.push({
      type: 'Feature',
      id: stateCode,
      properties: {
        ctry23cd,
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
  const geoJsonPath = ukAdapterPaths.nationsGeoJson;
  if (fs.existsSync(geoJsonPath)) {
    const raw = JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
    if (raw?.type === 'FeatureCollection' && Array.isArray(raw.features)) {
      return raw;
    }
  }

  await downloadUkNations({ force: false });
  if (!fs.existsSync(geoJsonPath)) {
    throw new Error('Missing UK nations source — run: yarn shapes sync uk-nations');
  }
  return JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
}

export type IngestUkNationsOptions = {
  forceDownload?: boolean;
};

export async function ingestUkNations(options: IngestUkNationsOptions = {}): Promise<number> {
  printSectionBox('UK nations', 'ingest constituent countries → GeoJSON');
  console.log(`  ${c.dim('input')}   ${ukAdapterPaths.nationsGeoJson}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(ukAdapterPaths.statesAll)}`);

  if (options.forceDownload) {
    await downloadUkNations({ force: true });
  }

  ensureDir(ukAdapterPaths.states);

  const raw = await readSourceFeatureCollection();
  const optimized = optimizeFeatureCollection(raw);
  writeJson(ukAdapterPaths.statesAll, optimized);

  printSuccess('UK nations ingest done', `${optimized.features.length.toLocaleString()} nations`);
  return optimized.features.length;
}
