import * as fs from 'fs';
import * as path from 'path';
import { adapterRoot, GEO_PIPELINE_ROOT } from '../../src/adapters/root.js';
import type { AdapterCompileWorkspace, AdapterDeliverWorkspace } from '../../src/adapters/types.js';

const root = adapterRoot('census');

function resolveDataDir(): string {
  if (process.env.CENSUS_DATA_DIR) return path.resolve(process.env.CENSUS_DATA_DIR);
  const legacy = process.env.GEO_PIPELINE_INGEST_ROOT ?? process.env.DOPPLER_INGEST_ROOT;
  if (legacy) return path.join(path.resolve(legacy), 'census');
  return path.join(root, 'data');
}

function resolveTigerStagingDir(): string {
  if (process.env.PLATFORM_TIGER_DIR) return path.resolve(process.env.PLATFORM_TIGER_DIR);
  const legacy = process.env.GEO_PIPELINE_STAGING_ROOT;
  if (legacy) return path.join(path.resolve(legacy), 'tiger');
  return path.join(root, 'staging', 'tiger');
}

function resolveZctaDir(): string {
  if (process.env.PLATFORM_GEO_ZCTA_DIR) return path.resolve(process.env.PLATFORM_GEO_ZCTA_DIR);
  return path.join(resolveDataDir(), 'zcta');
}

function resolvePlacesDir(): string {
  if (process.env.PLATFORM_GEO_PLACES_DIR) return path.resolve(process.env.PLATFORM_GEO_PLACES_DIR);
  return path.join(resolveDataDir(), 'places');
}

function resolveTractDir(): string {
  if (process.env.PLATFORM_GEO_TRACT_DIR) return path.resolve(process.env.PLATFORM_GEO_TRACT_DIR);
  return path.join(resolveDataDir(), 'tract');
}

function resolveZipH3Index(): string {
  const override = process.env.ZIP_H3_INDEX ?? process.env.GEOKIT_ZIP_H3_INDEX;
  if (override) return path.resolve(override);
  return path.join(resolveDataDir(), 'zip-h3-index.json');
}

function georefCountiesMarker(compileRoot: string): string {
  return path.join(compileRoot, 'us-geo-index/shapes/counties/all.json');
}

function resolveCompileBuildDir(): string {
  const override =
    process.env.CENSUS_COMPILE_BUILD_DIR ?? process.env.GEO_PIPELINE_BUILD_ROOT;
  if (override) return path.resolve(override);

  const adapterBuild = path.join(root, 'build');
  const legacyBuild = path.join(GEO_PIPELINE_ROOT, 'build');

  if (fs.existsSync(georefCountiesMarker(adapterBuild))) return adapterBuild;
  if (fs.existsSync(georefCountiesMarker(legacyBuild))) return legacyBuild;

  return adapterBuild;
}

function resolveGlobeCdnAppRoot(): string {
  const env = process.env.GLOBE_CDN_ROOT ?? process.env.DOPPLER_GLOBE_CDN_ROOT;
  if (env) return path.resolve(env);

  const inFieldwiseShapesHost = path.resolve(GEO_PIPELINE_ROOT, '..');
  if (fs.existsSync(path.join(inFieldwiseShapesHost, 'vercel.json'))) return inFieldwiseShapesHost;

  return path.join(root, 'deliver');
}

const data = resolveDataDir();
const deliver = resolveGlobeCdnAppRoot();
const compileBuild = resolveCompileBuildDir();

/** Census adapter workspace — talk to this instead of global path constants. */
export const censusAdapterPaths: AdapterDeliverWorkspace &
  AdapterCompileWorkspace & {
  readonly acs: string;
  readonly counties: string;
  readonly states: string;
  readonly zcta: string;
  readonly tract: string;
  readonly places: string;
  readonly tiger: string;
  readonly zips: string;
  readonly zipH3Index: string;
  readonly zctaAll: string;
  readonly tractAll: string;
  readonly countiesAll: string;
  readonly statesAll: string;
} = {
  id: 'census',
  root,
  data,
  staging: path.join(root, 'staging'),
  compileBuild,
  georefBuild: path.join(compileBuild, 'us-geo-index'),
  demographicsBuild: path.join(compileBuild, 'demographics-conus'),
  deliver,
  deliverBuild: path.join(deliver, 'dist'),
  acs: path.join(data, 'acs'),
  counties: path.join(data, 'counties'),
  states: path.join(data, 'states'),
  zcta: resolveZctaDir(),
  tract: resolveTractDir(),
  places: resolvePlacesDir(),
  tiger: resolveTigerStagingDir(),
  zips: path.join(data, 'zips.json'),
  zipH3Index: resolveZipH3Index(),
  zctaAll: path.join(resolveZctaDir(), 'all.json'),
  tractAll: path.join(resolveTractDir(), 'all.json'),
  countiesAll: path.join(data, 'counties', 'all.json'),
  statesAll: path.join(data, 'states', 'all.json'),
};

export { GEO_PIPELINE_ROOT };
