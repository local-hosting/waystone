/**
 * Resolve local GeoJSON source dirs for platform-geo.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  CENSUS_TRACT_DIR,
  CENSUS_ZCTA_DIR,
  GEOREF_BUILD,
  NIELSEN_DIR,
} from '../../repo-paths.js';

function dirHasGeoJson(dir: string): boolean {
  if (!fs.existsSync(dir)) return false;
  return fs.readdirSync(dir).some((name) => name.endsWith('.json'));
}

/** First existing dir with GeoJSON, else preferred default for error text. */
export function resolveGeoLayerSourceDir(
  layer: 'zcta' | 'tract',
  envOverride?: string
): { dir: string; found: boolean } {
  if (envOverride) {
    const dir = path.resolve(envOverride);
    return { dir, found: dirHasGeoJson(dir) };
  }

  const dir = layer === 'zcta' ? CENSUS_ZCTA_DIR : CENSUS_TRACT_DIR;
  return { dir, found: dirHasGeoJson(dir) };
}

export function resolveDmaSourceDir(): {
  dir: string;
  found: boolean;
  fromMarkets: boolean;
} {
  if (dirHasGeoJson(NIELSEN_DIR)) {
    return { dir: NIELSEN_DIR, found: true, fromMarkets: true };
  }

  const georefBuildDma = path.join(GEOREF_BUILD, 'shapes/dma');

  if (dirHasGeoJson(georefBuildDma)) {
    return { dir: georefBuildDma, found: true, fromMarkets: false };
  }

  return { dir: NIELSEN_DIR, found: false, fromMarkets: true };
}
