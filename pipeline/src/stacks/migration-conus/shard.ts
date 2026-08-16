/**
 * Shard county migration heatmap GeoJSON into geo-region lockers (migration-{region}).
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { readDmaRegionMap } from '../../georef/dma-region.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { stateAbbrFromCountyFips } from '../../census/county-state.js';
import type {
  MigrationCatalogV1,
  MigrationCountyAttrs,
  MigrationFeature,
  MigrationFeatureCollection,
  MigrationRegionPayloadV1,
  MigrationStateAttrsV1,
} from '../../lockers/types/migration-catalog.js';
import { MIGRATION_BUILD } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';
import {
  GEOREF_US_REGIONS,
  type GeorefUsRegionId,
} from '../../types/georef-regions.js';

const DEFAULT_VINTAGE = 'migration-2024';

type MigrationSourceFeature = MigrationFeature;

export function buildMigrationConus(): void {
  const log = stepLog('shard', 'migration-conus');
  const src = path.join(censusAdapterPaths.counties, 'migration.json');
  if (!fs.existsSync(src)) {
    throw new Error(`Missing migration source at ${src}`);
  }

  const vintage = process.env.MIGRATION_VINTAGE?.trim() || DEFAULT_VINTAGE;
  const dmaRegion = readDmaRegionMap();
  const source = readJson<MigrationFeatureCollection>(src);
  const byRegion = new Map<GeorefUsRegionId, MigrationSourceFeature[]>();

  for (const region of GEOREF_US_REGIONS) {
    byRegion.set(region, []);
  }

  for (const feature of source.features ?? []) {
    const dmaSlug = String(feature.properties?.dmaSlug ?? '').trim().toLowerCase();
    const region = dmaRegion[dmaSlug];
    if (!region) continue;
    byRegion.get(region)?.push(feature);
  }

  ensureDir(MIGRATION_BUILD);
  const regionsDir = path.join(MIGRATION_BUILD, 'regions');
  ensureDir(regionsDir);
  for (const file of fs.readdirSync(regionsDir)) {
    if (file.endsWith('.json')) fs.unlinkSync(path.join(regionsDir, file));
  }

  const regions: Record<string, number> = {};
  const regionIds: GeorefUsRegionId[] = [];
  let featureCount = 0;

  for (const regionId of GEOREF_US_REGIONS) {
    const features = byRegion.get(regionId) ?? [];
    if (features.length === 0) continue;
    const payload: MigrationRegionPayloadV1 = {
      type: 'FeatureCollection',
      features,
      regionId,
      vintage,
    };
    writeJson(path.join(regionsDir, `${regionId}.json`), payload);
    regions[regionId] = features.length;
    regionIds.push(regionId);
    featureCount += features.length;
  }


  const statesDir = path.join(MIGRATION_BUILD, 'states');
  ensureDir(statesDir);
  for (const file of fs.readdirSync(statesDir)) {
    if (file.endsWith('.json')) fs.unlinkSync(path.join(statesDir, file));
  }

  const byState = new Map<string, Record<string, MigrationCountyAttrs>>();
  for (const feature of source.features ?? []) {
    const props = feature.properties;
    if (!props?.fips) continue;
    const st = stateAbbrFromCountyFips(String(props.fips));
    if (!st) continue;
    let bucket = byState.get(st);
    if (!bucket) {
      bucket = {};
      byState.set(st, bucket);
    }
    bucket[String(props.fips)] = {
      fips: String(props.fips),
      dmaSlug: String(props.dmaSlug ?? '').toLowerCase(),
      migrationScore: Number(props.migrationScore ?? 0),
      pop: Number(props.pop ?? 0),
      rate: Number(props.rate ?? 0),
      inbound: Number(props.inbound ?? 0),
    };
  }

  const states = [...byState.keys()].sort();
  const stateCountyCount: Record<string, number> = {};
  for (const st of states) {
    const counties = byState.get(st)!;
    stateCountyCount[st] = Object.keys(counties).length;
    const payload: MigrationStateAttrsV1 = { state: st, vintage, counties };
    writeJson(path.join(statesDir, `${st}.json`), payload);
  }

  const catalog: MigrationCatalogV1 = {
    packageId: 'migration-conus',
    version: 1,
    vintage,
    description:
      'County migration heatmap (Census B07003 top quintile) by Doppler map region.',
    dependsOn: ['georef-conus'],
    deliveryUnit: 'admin1',
    source: 'census-b07003',
    lockerKeys: {
      catalog: 'migration.catalog.v1',
      region: 'migration.region.v1',
      state: 'migration.state.v1',
    },
    states,
    stateCountyCount,
    regions,
    regionIds,
    regionCount: regionIds.length,
    featureCount,
  };
  writeJson(path.join(MIGRATION_BUILD, 'catalog.json'), catalog);
  log.done(
    `${catalog.regionCount} regional migration shards, ${featureCount} counties`,
    'publish migration-{region} lockers'
  );
}
