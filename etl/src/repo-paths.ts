import * as path from 'path';
import { shapesCompilePath, shapesPublishPath } from './pipeline/workspace/data-home.js';
import { fileURLToPath } from 'url';
import {
  censusAdapterPaths,
  nielsenAdapterPaths,
} from './adapters/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Fieldwise feeds pipeline root (`services/fieldwise-shapes/pipeline`; legacy folder names: geo-pipeline, doppler). */
export const GEO_PIPELINE_ROOT = path.resolve(__dirname, '..');

/** Pipeline package root. */
export const PLATFORM_COMPILE_ROOT = GEO_PIPELINE_ROOT;

function resolveBuildRoot(): string {
  return shapesCompilePath();
}

/** Census adapter data paths (prefer censusAdapterPaths in new code). */
export const CENSUS_DIR = censusAdapterPaths.data;
export const CENSUS_COUNTIES_DIR = censusAdapterPaths.counties;
export const CENSUS_ZCTA_DIR = censusAdapterPaths.zcta;
export const CENSUS_TRACT_DIR = censusAdapterPaths.tract;
export const ZIP_H3_INDEX = censusAdapterPaths.zipH3Index;
export const TIGER_ZCTA_OUT = censusAdapterPaths.zctaAll;
export const TIGER_TRACT_OUT = censusAdapterPaths.tractAll;

/** Nielsen adapter data paths (prefer nielsenAdapterPaths in new code). */
export const NIELSEN_DIR = nielsenAdapterPaths.data;

/** Shared compile output under dist/compile. */
export const BUILD_DIR = resolveBuildRoot();
export const H3_INDEX_BUILD = shapesCompilePath('h3-index');
export const US_CROSSWALK_BUILD = censusAdapterPaths.usCrosswalkBuild;
export const US_CROSSWALK_NORMALIZED_DIR = path.join(US_CROSSWALK_BUILD, 'normalized');

/** Globe CDN — census adapter deliver workspace */
export const CDN_ROOT = censusAdapterPaths.deliver;
export const CDN_BUILD = shapesPublishPath();
export const CDN_EDGE_ROUTES = path.join(CDN_BUILD, '_edge', 'routes.json');

export const COMPILE_MANIFEST_CROSSWALK = path.join(
  PLATFORM_COMPILE_ROOT,
  'compile-manifests/us-crosswalk'
);


import {
  PLATFORM_H3_REFERENCE_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
  VENUE_H3_RESOLUTION,
} from './h3-resolution.js';

export {
  PLATFORM_H3_REFERENCE_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
  VENUE_H3_RESOLUTION,
};

/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const H3_RES_SYNC = PLATFORM_H3_RESOLUTION;
/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const H3_RES_PLATFORM = PLATFORM_H3_RESOLUTION;
/** @deprecated Use PLATFORM_H3_REFERENCE_RESOLUTION */
export const H3_RES_REFERENCE = PLATFORM_H3_REFERENCE_RESOLUTION;
/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const H3_RES_CELL = PLATFORM_H3_RESOLUTION;
/** @deprecated Use PLATFORM_H3_RESOLUTION */

export {
  censusAdapterPaths,
  nielsenAdapterPaths,
} from './adapters/index.js';
