/**
 * Build platform-geo lockers from local GeoJSON (no publish / no remote fetch).
 *
 * @deprecated Never wired to Trustbase publish — use Globe CDN (`yarn dist`) for public shapes.
 *
 * Output: `build/platform-geo/{manifest,dma,zcta,tract}/`
 * Locker names have no prefix — e.g. `augusta`, `ga`, `13245`.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  GEOREF_COUNTIES_DIR,
  PLATFORM_GEO_BUILD,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { printSuccess } from '../../pipeline/section-box.js';
import { c } from '../../pipeline/terminal-color.js';
import type { CountyFeature } from '../../types/county-feature.js';
import {
  asFeatureCollection,
  shardFeatures,
  toFeatureCollection,
  tractBucketId,
  zctaBucketId,
} from './platform-geo-shard.js';
import {
  resolveDmaSourceDir,
  resolveGeoLayerSourceDir,
} from './sources.js';
import { NIELSEN_DIR } from '../../repo-paths.js';

export const PLATFORM_GEO_MANIFEST_LOCKER = 'manifest';

export type PlatformGeoLayerStats = {
  lockerCount: number;
  totalBytes: number;
  maxLockerBytes: number;
};

export type PlatformGeoManifestV1 = {
  packageId: 'platform-geo';
  version: 1;
  description: string;
  layers: {
    dma: { lockers: string[] };
    zcta: { lockers: string[] };
    tract: { lockers: string[] };
  };
  stats: {
    dma: PlatformGeoLayerStats;
    zcta: PlatformGeoLayerStats;
    tract: PlatformGeoLayerStats;
  };
};

type PolyFeature = Feature<Polygon | MultiPolygon>;

function layerStats(lockerIds: string[], dir: string): PlatformGeoLayerStats {
  let totalBytes = 0;
  let maxLockerBytes = 0;
  for (const id of lockerIds) {
    const bytes = fs.statSync(path.join(dir, `${id}.json`)).size;
    totalBytes += bytes;
    maxLockerBytes = Math.max(maxLockerBytes, bytes);
  }
  return { lockerCount: lockerIds.length, totalBytes, maxLockerBytes };
}

function dmaToFeatureCollection(raw: {
  slug: string;
  name?: string;
  geometry: Polygon | MultiPolygon;
}): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: raw.geometry,
        properties: { slug: raw.slug, name: raw.name ?? raw.slug },
      },
    ],
  };
}

function buildDmaLockers(destDir: string): string[] {
  const { dir: dmaSrc, found, fromMarkets } = resolveDmaSourceDir();
  if (!found) {
    throw new Error(
      `Missing DMA shapes. Run: yarn build:georef — or add ${NIELSEN_DIR}/*.json`
    );
  }
  if (fromMarkets) {
    console.log(`  dma source: adapters/nielsen/data/`);
  }

  ensureDir(destDir);
  const lockerIds: string[] = [];

  for (const name of fs.readdirSync(dmaSrc)) {
    if (!name.endsWith('.json')) continue;
    const slug = name.replace(/\.json$/, '');
    if (slug === 'regions') continue;
    const srcPath = path.join(dmaSrc, name);
    if (!fs.statSync(srcPath).isFile()) continue;

    const raw = readJson<{ slug?: string; name?: string; geometry?: Polygon | MultiPolygon }>(
      srcPath
    );
    if (!raw.geometry) continue;

    const payload = dmaToFeatureCollection({
      slug: raw.slug ?? slug,
      name: raw.name,
      geometry: raw.geometry,
    });
    writeJson(path.join(destDir, `${slug}.json`), payload);
    lockerIds.push(slug);
  }

  lockerIds.sort();
  return lockerIds;
}

function listPreShardedLockers(srcDir: string): string[] {
  if (!fs.existsSync(srcDir)) return [];
  return fs
    .readdirSync(srcDir)
    .filter((name) => name.endsWith('.json') && name !== 'all.json')
    .map((name) => name.replace(/\.json$/, ''))
    .sort();
}

function copyPreShardedLayer(
  srcDir: string,
  destDir: string,
  layerLabel: string
): string[] | null {
  const preSharded = listPreShardedLockers(srcDir);
  if (preSharded.length === 0) return null;

  ensureDir(destDir);
  for (const id of preSharded) {
    const fc = asFeatureCollection(readJson(path.join(srcDir, `${id}.json`)));
    writeJson(path.join(destDir, `${id}.json`), fc);
  }
  console.log(`  ${layerLabel}: ${preSharded.length} lockers (pre-sharded source)`);
  return preSharded;
}

function buildZctaFromNational(
  srcPath: string,
  destDir: string,
  counties: CountyFeature[]
): string[] {
  const fc = asFeatureCollection(readJson(srcPath));
  const features = fc.features.filter(
    (f): f is PolyFeature =>
      !!f.geometry &&
      (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon')
  );

  const buckets = shardFeatures(features, (f) => zctaBucketId(f, counties));
  ensureDir(destDir);
  const lockerIds = [...buckets.keys()].sort();
  for (const id of lockerIds) {
    writeJson(path.join(destDir, `${id}.json`), toFeatureCollection(buckets.get(id)!));
  }
  console.log(`  zcta: ${lockerIds.length} state lockers (from all.json)`);
  return lockerIds;
}

function buildTractFromNational(srcPath: string, destDir: string): string[] {
  const fc = asFeatureCollection(readJson(srcPath));
  const features = fc.features.filter(
    (f): f is PolyFeature =>
      !!f.geometry &&
      (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon')
  );

  const buckets = shardFeatures(features, (f) => tractBucketId(f.properties ?? {}));
  ensureDir(destDir);
  const lockerIds = [...buckets.keys()].sort();
  for (const id of lockerIds) {
    writeJson(path.join(destDir, `${id}.json`), toFeatureCollection(buckets.get(id)!));
  }
  console.log(`  tract: ${lockerIds.length} county lockers (from all.json)`);
  return lockerIds;
}

function buildLayerFromSource(
  srcDir: string,
  destDir: string,
  layerLabel: 'zcta' | 'tract',
  counties: CountyFeature[],
  found: boolean
): string[] {
  if (!found) {
    console.warn(`  ⚠️  skip ${layerLabel}: add GeoJSON under ${srcDir}/`);
    console.warn(`      (all.json or pre-sharded {id}.json — see adapters/census/data/{zcta,tract}/)`);
    return [];
  }

  const preSharded = copyPreShardedLayer(srcDir, destDir, layerLabel);
  if (preSharded) return preSharded;

  const allPath = path.join(srcDir, 'all.json');
  if (!fs.existsSync(allPath)) {
    console.warn(
      `  ⚠️  skip ${layerLabel}: add ${srcDir}/all.json or ${srcDir}/{id}.json files`
    );
    return [];
  }

  if (layerLabel === 'zcta') {
    return buildZctaFromNational(allPath, destDir, counties);
  }
  return buildTractFromNational(allPath, destDir);
}

export function buildPlatformGeo(): PlatformGeoManifestV1 {
  console.log(`  ${c.dim('output')}  ${PLATFORM_GEO_BUILD}`);

  const dmaDir = path.join(PLATFORM_GEO_BUILD, 'dma');
  const zctaDir = path.join(PLATFORM_GEO_BUILD, 'zcta');
  const tractDir = path.join(PLATFORM_GEO_BUILD, 'tract');
  ensureDir(PLATFORM_GEO_BUILD);

  const countiesPath = path.join(GEOREF_COUNTIES_DIR, 'all.json');
  const counties = fs.existsSync(countiesPath)
    ? readJson<{ features: CountyFeature[] }>(countiesPath).features
    : [];

  console.log('  dma…');
  const dmaLockers = buildDmaLockers(dmaDir);

  console.log('  zcta…');
  const zctaSource = resolveGeoLayerSourceDir(
    'zcta',
    process.env.PLATFORM_GEO_ZCTA_DIR
  );
  const zctaLockers = buildLayerFromSource(
    zctaSource.dir,
    zctaDir,
    'zcta',
    counties,
    zctaSource.found
  );

  console.log('  tract…');
  const tractSource = resolveGeoLayerSourceDir(
    'tract',
    process.env.PLATFORM_GEO_TRACT_DIR
  );
  const tractLockers = buildLayerFromSource(
    tractSource.dir,
    tractDir,
    'tract',
    counties,
    tractSource.found
  );

  const manifest: PlatformGeoManifestV1 = {
    packageId: 'platform-geo',
    version: 1,
    description:
      'Toggleable GeoJSON layers (DMA, ZCTA, census tracts). Locker ids have no prefix.',
    layers: {
      dma: { lockers: dmaLockers },
      zcta: { lockers: zctaLockers },
      tract: { lockers: tractLockers },
    },
    stats: {
      dma: layerStats(dmaLockers, dmaDir),
      zcta: layerStats(zctaLockers, zctaDir),
      tract: layerStats(tractLockers, tractDir),
    },
  };

  writeJson(path.join(PLATFORM_GEO_BUILD, 'manifest.json'), manifest);

  printSuccess(
    `platform-geo: dma=${dmaLockers.length} zcta=${zctaLockers.length} tract=${tractLockers.length}`
  );
  return manifest;
}
