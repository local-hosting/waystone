/**
 * Normalize georef-conus — round county geometries for stable crosswalk/derive.
 */

import * as fs from 'fs';
import * as path from 'path';
import { roundGeometry, type MultiPolygon, type Polygon } from '@doppler-group/geokit';
import {
  GEOREF_BUILD,
  GEOREF_COUNTIES_DIR,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import type { CountyFeature } from '../../types/county-feature.js';
import { resolveNormalizedCountiesPath } from '../../georef/paths.js';
import { formatBytes, stepLog } from '../../pipeline/log.js';

const GEO_PRECISION = 5;

export function normalizeGeorefConus(): void {
  const log = stepLog('normalize', 'georef-conus');
  const source = path.join(GEOREF_COUNTIES_DIR, 'all.json');
  if (!fs.existsSync(source)) {
    throw new Error(`normalize georef-conus: run extract first — missing ${source}`);
  }

  log.file('source', source);

  const { features } = readJson<{ features: CountyFeature[] }>(source);
  const normalizedFeatures = features.map((feat) => {
    if (!feat.geometry) return feat;
    const { region: _region, ...platformProps } = feat.properties ?? {};
    return {
      ...feat,
      properties: platformProps,
      geometry: roundGeometry(feat.geometry, GEO_PRECISION) as Polygon | MultiPolygon,
    };
  });

  const dest = resolveNormalizedCountiesPath();
  ensureDir(path.dirname(dest));
  writeJson(dest, { type: 'FeatureCollection', features: normalizedFeatures });

  writeJson(path.join(GEOREF_BUILD, 'normalized/meta.json'), {
    countiesSource: source,
    featureCount: normalizedFeatures.length,
    geoPrecision: GEO_PRECISION,
  });

  log.line(`geo precision: ${GEO_PRECISION} decimal places`);
  log.file(
    'output',
    dest,
    `${normalizedFeatures.length} counties, ${formatBytes(fs.statSync(dest).size)}`
  );
  log.done('counties normalized');
}
