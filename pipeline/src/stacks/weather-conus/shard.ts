/**
 * Shard county weather normals GeoJSON into geo-region lockers (weather-{region}).
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { readDmaRegionMap } from '../../georef/dma-region.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { stateAbbrFromCountyFips } from '../../census/county-state.js';
import type {
  WeatherCatalogV1,
  WeatherCountyAttrs,
  WeatherFeature,
  WeatherFeatureCollection,
  WeatherRegionPayloadV1,
  WeatherStateAttrsV1,
} from '../../lockers/types/weather-catalog.js';
import { WEATHER_BUILD } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';
import {
  GEOREF_US_REGIONS,
  type GeorefUsRegionId,
} from '../../types/georef-regions.js';

const DEFAULT_VINTAGE = 'weather-normals';

type WeatherSourceFeature = WeatherFeature;

export function buildWeatherConus(): void {
  const log = stepLog('shard', 'weather-conus');
  const src = path.join(censusAdapterPaths.counties, 'normals.json');
  if (!fs.existsSync(src)) {
    throw new Error(`Missing weather source at ${src}`);
  }

  const vintage = process.env.WEATHER_VINTAGE?.trim() || DEFAULT_VINTAGE;
  const dmaRegion = readDmaRegionMap();
  const source = readJson<WeatherFeatureCollection>(src);
  const byRegion = new Map<GeorefUsRegionId, WeatherSourceFeature[]>();

  for (const region of GEOREF_US_REGIONS) {
    byRegion.set(region, []);
  }

  for (const feature of source.features ?? []) {
    const dmaSlug = String(feature.properties?.dmaSlug ?? '').trim().toLowerCase();
    const region = dmaRegion[dmaSlug];
    if (!region) continue;
    byRegion.get(region)?.push(feature);
  }

  ensureDir(WEATHER_BUILD);
  const regionsDir = path.join(WEATHER_BUILD, 'regions');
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
    const payload: WeatherRegionPayloadV1 = {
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


  const statesDir = path.join(WEATHER_BUILD, 'states');
  ensureDir(statesDir);
  for (const file of fs.readdirSync(statesDir)) {
    if (file.endsWith('.json')) fs.unlinkSync(path.join(statesDir, file));
  }

  const byState = new Map<string, Record<string, WeatherCountyAttrs>>();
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
      avgHighF: Number(props.avgHighF ?? 0),
      avgLowF: Number(props.avgLowF ?? 0),
      precipIn: Number(props.precipIn ?? 0),
    };
  }

  const states = [...byState.keys()].sort();
  const stateCountyCount: Record<string, number> = {};
  for (const st of states) {
    const counties = byState.get(st)!;
    stateCountyCount[st] = Object.keys(counties).length;
    const payload: WeatherStateAttrsV1 = { state: st, vintage, counties };
    writeJson(path.join(statesDir, `${st}.json`), payload);
  }

  const catalog: WeatherCatalogV1 = {
    packageId: 'weather-conus',
    version: 1,
    vintage,
    description:
      'County climate normals (avg high/low temp, precipitation) by Doppler map region.',
    dependsOn: ['georef-conus'],
    deliveryUnit: 'admin1',
    source: 'county-normals',
    lockerKeys: {
      catalog: 'weather.catalog.v1',
      region: 'weather.region.v1',
      state: 'weather.state.v1',
    },
    states,
    stateCountyCount,
    regions,
    regionIds,
    regionCount: regionIds.length,
    featureCount,
  };
  writeJson(path.join(WEATHER_BUILD, 'catalog.json'), catalog);
  log.done(
    `${catalog.regionCount} regional weather shards, ${featureCount} counties`,
    'publish weather-{region} lockers'
  );
}
