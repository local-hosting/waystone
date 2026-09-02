/**
 * Export dissolved state boundaries — bulk index + per-state shards.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { GlobeCountry } from '../../../app/types/globe.js';
import {
  canadaDivisionKind,
} from '../../adapters/canada/provinces.js';
import {
  globeCountryRelPath,
  globeCanadaDivisionShapeUrl,
  globeStateShapeUrl,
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
  if (country === 'ca') {
    ensureDir(path.join(options.destRoot, globeCountryRelPath(country, 'province')));
    ensureDir(path.join(options.destRoot, globeCountryRelPath(country, 'territory')));
  } else {
    ensureDir(path.join(options.destRoot, globeCountryRelPath(country, 'state')));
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
    const shardRel =
      country === 'ca'
        ? globeCountryRelPath(country, canadaDivisionKind(stateCode), `${stateCode}.json`)
        : globeCountryRelPath(country, 'state', `${stateCode}.json`);
    const shardPath = path.join(options.destRoot, shardRel);
    if (sourceMtimeMs != null && !isDestOlderThan(shardPath, sourceMtimeMs)) continue;
    writeJson(shardPath, feature satisfies Feature<Polygon | MultiPolygon>);
    shardUrls.push(
      country === 'ca'
        ? globeCanadaDivisionShapeUrl(stateCode)
        : globeStateShapeUrl(stateCode, country)
    );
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
