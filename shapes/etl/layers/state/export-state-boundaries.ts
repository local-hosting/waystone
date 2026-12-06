/**
 * Export dissolved state boundaries — bulk index + per-state shards.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { GlobeCountry } from '../../../app/types/globe.js';
import { admin1ShardSegment, admin1ShardSegmentsForCountry } from '../../../src/types/country-taxonomy.js';
import {
  globeCountryRelPath,
  globeAdmin1ShapeUrl,
  globeCountryOutlineUrl,
  globeStatesBulkUrl,
  GLOBE_DEFAULT_COUNTRY,
} from '../../../app/paths-node.js';
import { buildCountryBoundaryFeature } from './build-country-boundary.js';
import { ensureDir, isDestOlderThan, writeJson } from '../../src/fs/io.js';

export type ExportStateBoundariesResult = {
  bulkUrl: string;
  bulkBytes: number;
  countryUrl: string;
  countryBytes: number;
  shardCount: number;
  shardUrls: string[];
};

export function exportStateBoundaries(options: {
  destRoot: string;
  statesCollection: FeatureCollection<Polygon | MultiPolygon>;
  country?: GlobeCountry;
  sourceMtimeMs?: number;
}): ExportStateBoundariesResult {
  const country = options.country ?? GLOBE_DEFAULT_COUNTRY;
  const indexesDir = path.join(options.destRoot, globeCountryRelPath(country, 'indexes'));
  ensureDir(indexesDir);
  for (const segment of admin1ShardSegmentsForCountry(country)) {
    ensureDir(path.join(options.destRoot, globeCountryRelPath(country, segment)));
  }

  const bulkPath = path.join(indexesDir, 'states.json');
  const countryPath = path.join(indexesDir, 'country.json');
  const sourceMtimeMs = options.sourceMtimeMs;
  if (sourceMtimeMs == null || isDestOlderThan(bulkPath, sourceMtimeMs)) {
    writeJson(bulkPath, options.statesCollection);
  }
  if (sourceMtimeMs == null || isDestOlderThan(countryPath, sourceMtimeMs)) {
    writeJson(countryPath, buildCountryBoundaryFeature(options.statesCollection, country));
  }

  const shardUrls: string[] = [];
  for (const feature of options.statesCollection.features) {
    const stateCode = String(feature.properties?.stateCode ?? '').toLowerCase();
    if (!stateCode) continue;
    const shardRel = globeCountryRelPath(
      country,
      admin1ShardSegment(country, stateCode),
      `${stateCode}.json`
    );
    const shardPath = path.join(options.destRoot, shardRel);
    const shardUrl = globeAdmin1ShapeUrl(stateCode, country);
    if (sourceMtimeMs != null && !isDestOlderThan(shardPath, sourceMtimeMs)) {
      if (fs.existsSync(shardPath)) {
        shardUrls.push(shardUrl);
      }
      continue;
    }
    writeJson(shardPath, feature satisfies Feature<Polygon | MultiPolygon>);
    shardUrls.push(shardUrl);
  }

  shardUrls.sort((a, b) => a.localeCompare(b));

  return {
    bulkUrl: globeStatesBulkUrl(country),
    bulkBytes: fs.statSync(bulkPath).size,
    countryUrl: globeCountryOutlineUrl(country),
    countryBytes: fs.statSync(countryPath).size,
    shardCount: shardUrls.length,
    shardUrls,
  };
}
