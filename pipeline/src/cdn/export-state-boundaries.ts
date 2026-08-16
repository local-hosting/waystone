/**
 * Export dissolved state boundaries — bulk index + per-state shards.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { GlobeCdnCountry } from '@corio-platforms/globe-static/types';
import {
  globeCountryRelPath,
  globeStateShapeUrl,
  globeStatesBulkUrl,
  GLOBE_DEFAULT_COUNTRY,
} from '@corio-platforms/globe-static/paths/node';
import { ensureDir, writeJson } from '../fs/io.js';

export type ExportStateBoundariesResult = {
  bulkUrl: string;
  bulkBytes: number;
  shardCount: number;
  shardUrls: string[];
};

export function exportStateBoundaries(options: {
  destRoot: string;
  statesCollection: FeatureCollection<Polygon | MultiPolygon>;
  country?: GlobeCdnCountry;
}): ExportStateBoundariesResult {
  const country = options.country ?? GLOBE_DEFAULT_COUNTRY;
  const indexesDir = path.join(options.destRoot, globeCountryRelPath(country, 'indexes'));
  const stateDir = path.join(options.destRoot, globeCountryRelPath(country, 'state'));
  ensureDir(indexesDir);
  ensureDir(stateDir);

  const bulkPath = path.join(indexesDir, 'states.json');
  writeJson(bulkPath, options.statesCollection);

  const shardUrls: string[] = [];
  for (const feature of options.statesCollection.features) {
    const stateCode = String(feature.properties?.stateCode ?? '').toLowerCase();
    if (!stateCode) continue;
    const shardPath = path.join(stateDir, `${stateCode}.json`);
    writeJson(shardPath, feature satisfies Feature<Polygon | MultiPolygon>);
    shardUrls.push(globeStateShapeUrl(stateCode, country));
  }

  shardUrls.sort((a, b) => a.localeCompare(b));

  return {
    bulkUrl: globeStatesBulkUrl(country),
    bulkBytes: fs.statSync(bulkPath).size,
    shardCount: shardUrls.length,
    shardUrls,
  };
}
