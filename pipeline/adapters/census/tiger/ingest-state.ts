/**
 * Census TIGER/Line national state boundaries → states/all.json.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { open as openShapefile } from 'shapefile';
import yauzl from 'yauzl';
import { roundGeometry } from '@doppler-group/geokit';
import { convertToGeoJSON } from '../../../host/formats/index.js';
import { relFromRoot } from '../../../host/adapters/root.js';
import { ensureDir, writeJson } from '../../../host/fs/io.js';
import { printSectionBox, printSuccess } from '../../../host/pipeline/section-box.js';
import { c } from '../../../host/pipeline/terminal-color.js';
import { censusAdapterPaths } from '../paths.js';
import { FIPS_TO_STATE } from '../../../host/stacks/platform-geo/platform-geo-shard.js';

const GEO_PRECISION = 5;

function pickString(raw: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function stateCodeFromProps(props: Record<string, unknown> | null): string | undefined {
  if (!props) return undefined;
  const stusps = pickString(props, 'STUSPS', 'stusps');
  if (stusps) return stusps.toLowerCase();
  const stateFips = pickString(props, 'STATEFP', 'STATEFP20', 'STATEFP10');
  if (stateFips) return FIPS_TO_STATE[stateFips.padStart(2, '0')];
  return undefined;
}

function optimizeFeatureCollection(raw: FeatureCollection): FeatureCollection<Polygon | MultiPolygon> {
  const features: Feature<Polygon | MultiPolygon>[] = [];

  for (const feature of raw.features) {
    const geometry = feature.geometry;
    if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue;

    const props = feature.properties as Record<string, unknown> | null;
    const stateFips = pickString(props ?? {}, 'STATEFP', 'STATEFP20', 'STATEFP10')?.padStart(2, '0');
    const stateCode = stateCodeFromProps(props);
    if (!stateFips || !stateCode) continue;

    features.push({
      type: 'Feature',
      properties: {
        stateFips,
        stateCode,
        name: pickString(props ?? {}, 'NAME', 'name') ?? stateCode.toUpperCase(),
      },
      geometry: roundGeometry(geometry, GEO_PRECISION) as Polygon | MultiPolygon,
    });
  }

  features.sort((left, right) =>
    String(left.properties?.stateCode ?? '').localeCompare(String(right.properties?.stateCode ?? ''))
  );

  return { type: 'FeatureCollection', features };
}

async function convertStateZip(zipPath: string): Promise<FeatureCollection<Polygon | MultiPolygon>> {
  console.log(`  converting ${path.basename(zipPath)}…`);
  const raw = await convertToGeoJSON(
    zipPath,
    { zip: { tempDir: path.join(censusAdapterPaths.tiger, '.tmp', 'state') } },
    { openShapefile, yauzl }
  );
  const optimized = optimizeFeatureCollection(raw);
  console.log(`  → ${optimized.features.length} states/territories`);
  return optimized;
}

function findStateZip(): string | null {
  if (!fs.existsSync(censusAdapterPaths.tiger)) return null;
  const zips = fs
    .readdirSync(censusAdapterPaths.tiger)
    .filter((name) => name.endsWith('.zip') && /(?:^|_)state/i.test(name) && !/county/i.test(name))
    .map((name) => path.join(censusAdapterPaths.tiger, name));
  if (zips.length === 0) return null;
  if (zips.length > 1) console.warn(`  multiple state zips; using ${path.basename(zips[0]!)}`);
  return zips[0]!;
}

export type IngestTigerStateOptions = { stateZip?: string };

export async function ingestTigerStates(options: IngestTigerStateOptions = {}): Promise<number> {
  printSectionBox('Census TIGER', 'ingest state shapefile → GeoJSON');
  console.log(`  ${c.dim('input')}   ${censusAdapterPaths.tiger}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(censusAdapterPaths.statesAll)}`);

  ensureDir(censusAdapterPaths.tiger);
  ensureDir(censusAdapterPaths.states);

  const stateZip = options.stateZip ?? findStateZip();
  if (!stateZip) {
    console.warn('  ⚠️  no *state*.zip in adapters/census/staging/tiger/');
    console.warn('      Download: yarn geo download tiger-state');
    return 0;
  }

  const fc = await convertStateZip(stateZip);
  writeJson(censusAdapterPaths.statesAll, fc);
  const mb = (fs.statSync(censusAdapterPaths.statesAll).size / 1024 / 1024).toFixed(1);
  printSuccess(`${relFromRoot(censusAdapterPaths.statesAll)} (${mb} MB, ${fc.features.length} states)`);
  return fc.features.length;
}
