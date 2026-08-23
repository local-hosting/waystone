/**
 * Export globe CDN — census counties for Vercel.
 *
 * Hierarchical namespace:
 *   /us/indexes/counties.json
 *   /us/state/index
 *   /_edge/routes.json  (middleware index rewrites)
 */

import * as fs from 'fs';
import * as path from 'path';
import { exportCensusCounties, exportCensusPlaces, exportCensusZips } from '../../adapters/census/export.js';
import { canadaAdapterPaths } from '../../adapters/canada/paths.js';
import { canadaDivisionKind } from '../../adapters/canada/provinces.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { formatBytes, printSuccess, shortPath } from '../pipeline/log.js';
import {
  printAdapterSection,
  printSectionBox,
  printSectionDivider,
} from '../pipeline/section-box.js';
import { c } from '../pipeline/terminal-color.js';
import { CDN_BUILD, GEOREF_BUILD } from '../repo-paths.js';
import { ensureDir, writeJson } from '../fs/io.js';
import { deployShapesCdn } from './deploy.js';
import { resolveDistBuildScope } from './dist-build-scope.js';
import { resolveShapesCdnCountiesSrc } from './counties-source.js';
import type { CountyFeature } from '../types/county-feature.js';
import type { GlobeAssetEntry, GlobeManifestV2 } from '../../../host/types/globe.js';
import {
  buildGlobeRootManifest,
  writeGlobeNamespaceIndexes,
  writeCanadaNamespaceIndexes,
} from './globe-namespace.js';
import { buildShapesCdnEdgeRoutes } from '../../../host/edge/index.js';
import { buildStateIndexesFromCounties } from './states-index.js';
import { toCdnCountyCollection } from './county-cdn-feature.js';
import { readDmaRegionMap } from '../georef/dma-region.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveShapesCdnStatesSrc } from './states-source.js';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { buildCanadaProvinceCdnCollection } from './canada-province-cdn-feature.js';
import { exportCellLayerBundles } from './export-cell-layers.js';
import {
  buildShapesCdnUrlPreview,
  printShapesCdnUrlPreview,
  type ShapesCdnUrlPreview,
} from './globe-url-preview.js';

export { buildShapesCdnUrlPreview, printShapesCdnUrlPreview } from './globe-url-preview.js';
export type { ShapesCdnUrlPreview, ShapesCdnUrlPreviewGroup } from './globe-url-preview.js';
import {
  exportVenueGeopoints,
  resolvePlacesDataVenuesDir,
} from './export-venue-geopoints.js';
import { exportH3Crosswalk } from './export-h3-crosswalk.js';
import { copyUsGeoIndexToDist } from './copy-us-geo-index-to-dist.js';
import { writeShapesCdnViewAssets, resolveMaptilerKey } from './write-view-assets.js';
import { verifyMaptilerAllowlist } from './verify-maptiler-key.js';
import {
  assertGlobeGeoJsonGate,
  runGlobeGeoJsonGateForBuild,
  runGlobeGeoJsonGateForSources,
} from './validate-globe-shapes.js';
import { exportNielsenDma, listNielsenDmaShapes } from '../../adapters/nielsen/export.js';
import { exportDmaRegionClusters } from './export-dma-region-clusters.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import {
  logCellLayerExport,
  logCityExport,
  logCountyExport,
  logDmaExport,
  logDmaRegionExport,
  logH3CrosswalkExport,
  logStatesExport,
  logZipExport,
} from './export-globe-log.js';
import {
  buildGlobeBuildPlan,
  printGlobeBuildPlan,
} from './globe-build-plan.js';
import { printGlobeAssetSummary } from './globe-asset-summary.js';
import {
  globeCountiesBulkUrl,
  globeCountryRelPath,
  globeDmaMarketShapeUrl,
  globeProviderRelPath,
  globeVenueGeopointsUrl,
  NIELSEN_DMA_PROVIDER,
} from '../../../host/paths-node.js';
import {
  assertShapesCdnBrowseIndexesExist,
  resolveRequiredBrowseIndexes,
} from './validate-browse-indexes.js';
import { assertCanonicalBrowseUrlsInDist } from './validate-canonical-browse-urls.js';

export type ExportShapesCdnOptions = {
  georefBuild?: string;
  destRoot?: string;
  countiesSrc?: string;
  zctaSrc?: string;
  dryRun?: boolean;
  /** Skip GeoJSON verification gate (not recommended). */
  skipGeoJsonGate?: boolean;
  /** Skip live MapTiler key verification (unit tests only). */
  skipMaptilerVerify?: boolean;
  /** Fail export when globe CDN hosts are missing from the MapTiler referrer allowlist. */
  requireMaptilerAllowlist?: boolean;
  /** Copy public venue geopoints from places-data (opt-in; venues belong on platform lockers). */
  includeVenues?: boolean;
  /** Export Nielsen DMA market shapes (`/markets/dma/{slug}`). */
  includeMarkets?: boolean;
  /** Included in build plan banner only. */
  publish?: boolean;
  /** Override places-data build/public/venues directory. */
  placesDataVenuesDir?: string;
  /** Skip US census/georef layers (auto when only Canada is ingested). */
  skipUs?: boolean;
  /** Export Canada CSD places only. */
  canadaOnly?: boolean;
  /** Override Canada places root (default adapters/canada/data/places). */
  canadaPlacesSrc?: string;
  /** Wipe dist/ before export (default: preserve existing output). */
  cleanDist?: boolean;
};

export type ExportShapesCdnResult = {
  manifest: GlobeManifestV2;
  urlPreview: ShapesCdnUrlPreview;
};

function clearDir(dir: string): void {
  if (!fs.existsSync(dir)) return;

  const rmOpts = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 } as const;
  try {
    fs.rmSync(dir, rmOpts);
    return;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOTEMPTY' && code !== 'EBUSY' && code !== 'EPERM') {
      throw err;
    }
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    fs.rmSync(path.join(dir, entry.name), rmOpts);
  }

  const remaining = fs.readdirSync(dir);
  if (remaining.length > 0) {
    throw new Error(
      `dist build: could not clear ${dir} (${remaining.length} entries remain) — stop yarn dev if it is serving dist/`
    );
  }
}

function readCountyFeatures(countiesSrc: string): CountyFeature[] {
  const raw = JSON.parse(fs.readFileSync(countiesSrc, 'utf8')) as {
    features?: CountyFeature[];
  };
  return raw.features ?? [];
}

function collectCountyFips(features: CountyFeature[]): string[] {
  return features
    .map((feature) => feature.properties?.fips)
    .filter((fips): fips is string => Boolean(fips));
}

function collectStateCodes(features: CountyFeature[]): string[] {
  const { statesIndex } = buildStateIndexesFromCounties(features);
  return statesIndex.states.map((state) => state.code);
}

function buildExportUrlPreview(
  manifest: GlobeManifestV2,
  countyFeatures: CountyFeature[],
  zipCodes: string[],
  scope: import('./dist-build-scope.js').DistBuildScope,
  canadaProvinceCodes: string[] = []
): ShapesCdnUrlPreview {
  return buildShapesCdnUrlPreview({
    manifest,
    countyFips: scope.includeUs ? collectCountyFips(countyFeatures) : [],
    stateCodes: scope.includeUs ? collectStateCodes(countyFeatures) : [],
    zipCodes: scope.includeUs ? zipCodes : [],
    scope: {
      includeUs: scope.includeUs,
      includeCanada: scope.includeCanada,
      canadaProvinceCodes,
    },
  });
}

function collectDmaMarketAssets(
  destRoot: string,
  dryRun: boolean
): { assets: GlobeAssetEntry[]; slugs: string[] } {
  const shapes = listNielsenDmaShapes(nielsenAdapterPaths.data);
  const assets: GlobeAssetEntry[] = [];
  const slugs: string[] = [];
  const dmaDir = path.join(destRoot, globeProviderRelPath(NIELSEN_DMA_PROVIDER));

  for (const shape of shapes) {
    slugs.push(shape.slug);
    const filePath = path.join(dmaDir, `${shape.slug}.json`);
    const bytes = dryRun
      ? Buffer.byteLength(`${JSON.stringify(shape)}\n`, 'utf8')
      : fs.existsSync(filePath)
        ? fs.statSync(filePath).size
        : 0;
    assets.push({
      kind: 'market',
      country: 'us',
      provider: NIELSEN_DMA_PROVIDER.id,
      slug: shape.slug,
      url: globeDmaMarketShapeUrl(shape.slug),
      bytes,
      name: shape.name,
    });
  }

  return { assets, slugs };
}


export async function exportShapesCdn(
  options: ExportShapesCdnOptions = {}
): Promise<ExportShapesCdnResult> {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  const destRoot = options.destRoot ?? CDN_BUILD;
  const dryRun = options.dryRun ?? false;
  const includeVenues = options.includeVenues ?? false;
  const venuesSrc = includeVenues
    ? (options.placesDataVenuesDir ?? resolvePlacesDataVenuesDir())
    : null;

  const scope = resolveDistBuildScope({
    georefBuild,
    countiesSrc: options.countiesSrc,
    skipUs: options.skipUs,
    canadaOnly: options.canadaOnly,
  });
  const includeUs = scope.includeUs;
  const countiesSrc = scope.countiesSrc;
  let includeMarkets = (options.includeMarkets ?? true) && includeUs;

  if (scope.autoSkippedUs) {
    console.log(
      `  ${c.dim('us')}      skipped — no US county shapes (Canada-only build; run yarn ingest:us:counties for US)`
    );
  }

  const skipGeoJsonGate = options.skipGeoJsonGate ?? false;
  if (!skipGeoJsonGate && includeUs && countiesSrc) {
    const sourceGate = runGlobeGeoJsonGateForSources({
      countiesFile: countiesSrc,
    });
    assertGlobeGeoJsonGate(sourceGate);
  }

  const buildPlan = buildGlobeBuildPlan({
    includeUs: scope.includeUs,
    includeCanada: scope.includeCanada,
    includeMarkets,
    includeVenues,
    dryRun,
    publish: options.publish,
  });
  printGlobeBuildPlan(buildPlan);

  const countyFeatures = includeUs && countiesSrc ? readCountyFeatures(countiesSrc) : [];
  const dmaRegionBySlug = includeUs
    ? readDmaRegionMap(path.join(georefBuild, 'crosswalks'))
    : {};
  const cdnCountyFeatures = toCdnCountyCollection(countyFeatures, { dmaRegionBySlug }).features;
  let zipCodes: string[] = [];
  let zctaSrcPath: string | undefined;
  let dmaMarketSlugs: string[] = [];
  let includeH3Crosswalk = false;
  let canadaProvinceCatalogs: import('./export-census-places.js').StatePlaceCatalog[] = [];
  const assets: GlobeAssetEntry[] = [];
  const builtAt = new Date().toISOString();

  const countiesUrl = globeCountiesBulkUrl();

  if (dryRun && includeUs && countiesSrc) {
    assets.push({
      kind: 'counties',
      country: 'us',
      slug: 'all',
      url: countiesUrl,
      bytes: fs.statSync(countiesSrc).size,
    });
    if (venuesSrc) {
      for (const slug of fs.readdirSync(venuesSrc, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name.toLowerCase())) {
        const srcFile = path.join(venuesSrc, slug, 'index.json');
        if (!fs.existsSync(srcFile)) continue;
        assets.push({
          kind: 'venue-geopoints',
          country: 'us',
          slug,
          url: globeVenueGeopointsUrl(slug),
          bytes: fs.statSync(srcFile).size,
          name: slug,
        });
      }
    }
    if (includeMarkets) {
      const dmaAssets = collectDmaMarketAssets(destRoot, true);
      assets.push(...dmaAssets.assets);
      dmaMarketSlugs = dmaAssets.slugs;
    }
  }

  if (!dryRun) {
    if (options.cleanDist) {
      clearDir(destRoot);
      console.log(`  ${c.dim('dist')}     clean wipe → ${shortPath(destRoot)}`);
    } else if (fs.existsSync(destRoot)) {
      console.log(`  ${c.dim('dist')}     preserving existing output (yarn build --clean to wipe)`);
    }
    ensureDir(destRoot);

    let cityStateCatalogs: import('./export-census-places.js').StatePlaceCatalog[] = [];
    let venueBrandSlugs: string[] = [];
    const h3Export = includeUs
      ? exportH3Crosswalk({ destRoot, georefBuild })
      : { skipped: true as const };
    const geoIndexExport = includeUs
      ? copyUsGeoIndexToDist({ destRoot, georefBuild })
      : null;
    if (geoIndexExport?.skipped.length) {
      console.log(
        `  ${c.dim('indexes')}  skipped crosswalk copies: ${geoIndexExport.skipped.join(', ')}`
      );
    }

    if (includeUs && countiesSrc) {
        const countiesDir = path.join(destRoot, globeCountryRelPath('us', 'county'));
    const indexesDir = path.join(destRoot, globeCountryRelPath('us', 'indexes'));
    ensureDir(indexesDir);
    writeJson(path.join(indexesDir, 'counties.json'), toCdnCountyCollection(countyFeatures, { dmaRegionBySlug }));
    const statesSrc = resolveShapesCdnStatesSrc(georefBuild);
    const statesSourceMtimeMs = fs.statSync(statesSrc).mtimeMs;
    const statesCollection = buildCdnStatesCollection(readStateFeatures(statesSrc));
    const stateExport = exportStateBoundaries({
      destRoot,
      statesCollection,
      sourceMtimeMs: statesSourceMtimeMs,
    });
    exportCensusCounties({
      georefBuild,
      destDir: countiesDir,
      extensionless: true,
      writeBulk: false,
      countiesSrc,
    });

    assets.push({
      kind: 'counties',
      country: 'us',
      slug: 'all',
      url: countiesUrl,
      bytes: fs.statSync(path.join(indexesDir, 'counties.json')).size,
    });

    assets.push({
      kind: 'states',
      country: 'us',
      slug: 'all',
      url: stateExport.bulkUrl,
      bytes: stateExport.bulkBytes,
    });
    for (const shardUrl of stateExport.shardUrls) {
      const code = shardUrl.split('/').pop()?.replace('.json', '') ?? '';
      const shardPath = path.join(destRoot, globeCountryRelPath('us', 'state', `${code}.json`));
      assets.push({
        kind: 'states',
        country: 'us',
        slug: code,
        url: shardUrl,
        bytes: fs.existsSync(shardPath) ? fs.statSync(shardPath).size : 0,
      });
    }
    const cellLayerExport = exportCellLayerBundles({
      destRoot,
      countyFeatures: cdnCountyFeatures,
    });
    assets.push({
      kind: 'counties',
      country: 'us',
      slug: 'cell-layers-index',
      url: cellLayerExport.catalogUrl,
      bytes: fs.existsSync(path.join(destRoot, 'cell/layers/index.json'))
        ? fs.statSync(path.join(destRoot, 'cell/layers/index.json')).size
        : 0,
    });
    logCellLayerExport(cellLayerExport.bundleCount, cellLayerExport.totalBytes, cellLayerExport.catalogUrl);
    logCountyExport(cdnCountyFeatures.length, countiesUrl);
    logStatesExport(statesCollection.features.length, stateExport);

    zctaSrcPath = options.zctaSrc ?? censusAdapterPaths.zctaAll;
    if (fs.existsSync(zctaSrcPath)) {
      const zipExport = exportCensusZips({
        zctaSrc: zctaSrcPath,
        destDir: path.join(destRoot, globeCountryRelPath('us', 'zip')),
      });
      zipCodes = zipExport.zipCodes;
      if (zipExport.zipCount > 0) {
        logZipExport(zipExport.zipCount);
      }
    } else {
      console.warn(
        `  ${c.dim('zip')}     skipped — ingest ZCTA shapes (yarn ingest:us:zcta)`
      );
    }

    if (fs.existsSync(censusAdapterPaths.places)) {
      const placeExport = exportCensusPlaces({ destRoot, writeBulk: true });
      cityStateCatalogs = placeExport.stateCatalogs;
      if (placeExport.totalPlaces > 0) {
        logCityExport(placeExport.totalPlaces, placeExport.stateCatalogs);
      }
    } else {
      console.warn(
        `  ${c.dim('city')}    skipped — ingest places (yarn ingest:us:places)`
      );
    }

    if (includeMarkets) {
      const dmaDir = path.join(destRoot, globeProviderRelPath(NIELSEN_DMA_PROVIDER));
      try {
        const dmaExport = exportNielsenDma({
          destDir: dmaDir,
          extensionless: false,
          writeBundleAll: false,
        });
        const dmaAssets = collectDmaMarketAssets(destRoot, true);
        assets.push(...dmaAssets.assets);
        dmaMarketSlugs = dmaAssets.slugs;

        logDmaExport(dmaExport.count);

        const regionExport = exportDmaRegionClusters({
          destDir: dmaDir,
          dmaRegionMap: dmaRegionBySlug,
          dryRun,
        });
        logDmaRegionExport(regionExport.regionCount);
      } catch (err) {
        console.warn(
          `  ${c.dim('dma')}       skipped — ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
    }

    if (includeUs && !h3Export.skipped) {
      includeH3Crosswalk = true;
      logH3CrosswalkExport(h3Export);
    } else if (!includeUs) {
      console.log(`  ${c.dim('cell')}    skipped — Canada-only build`);
    }

    let canadaProvinceFeatures: import('geojson').Feature<
      import('geojson').Polygon | import('geojson').MultiPolygon
    >[] = [];

    if (scope.includeCanada) {
      if (fs.existsSync(canadaAdapterPaths.statesAll)) {
        const canadaStatesCollection = buildCanadaProvinceCdnCollection(
          readStateFeatures(canadaAdapterPaths.statesAll)
        );
        const canadaStatesSourceMtimeMs = fs.statSync(canadaAdapterPaths.statesAll).mtimeMs;
        const canadaStateExport = exportStateBoundaries({
          destRoot,
          statesCollection: canadaStatesCollection,
          country: 'ca',
          sourceMtimeMs: canadaStatesSourceMtimeMs,
        });
        canadaProvinceFeatures = canadaStatesCollection.features;
        assets.push({
          kind: 'states',
          country: 'ca',
          slug: 'all',
          url: canadaStateExport.bulkUrl,
          bytes: canadaStateExport.bulkBytes,
        });
        for (const shardUrl of canadaStateExport.shardUrls) {
          const code = shardUrl.split('/').pop()?.replace('.json', '') ?? '';
          const kind = canadaDivisionKind(code);
          const shardPath = path.join(
            destRoot,
            globeCountryRelPath('ca', kind, `${code}.json`)
          );
          assets.push({
            kind: 'states',
            country: 'ca',
            slug: code,
            url: shardUrl,
            bytes: fs.existsSync(shardPath) ? fs.statSync(shardPath).size : 0,
          });
        }
        logStatesExport(canadaStatesCollection.features.length, canadaStateExport);
      } else {
        console.warn(
          `  ${c.dim('ca')}      provinces skipped — ingest Canada PR (yarn ingest:canada:provinces)`
        );
      }

      const canadaPlacesSrc = options.canadaPlacesSrc ?? canadaAdapterPaths.places;
      if (fs.existsSync(canadaPlacesSrc)) {
        const canadaExport = exportCensusPlaces({
          destRoot,
          placesSrc: canadaPlacesSrc,
          country: 'ca',
          writeBulk: true,
        });
        canadaProvinceCatalogs = canadaExport.stateCatalogs;
        if (canadaExport.totalPlaces > 0) {
          logCityExport(canadaExport.totalPlaces, canadaExport.stateCatalogs, 'ca');
        }
      } else {
        console.warn(
          `  ${c.dim('ca')}      places skipped — ingest Canada CSD (yarn ingest:canada:places)`
        );
      }
    }

    if (includeUs && venuesSrc) {
      const venueExport = exportVenueGeopoints({ sourceDir: venuesSrc, destRoot });
      assets.push(...venueExport.assets);
      venueBrandSlugs = venueExport.brands.map((brand) => brand.slug);
      console.log(
        `  ${c.dim('venues')}    ${venueExport.brands.length} brands, ${venueExport.geotypes.length} types, ${venueExport.brands.reduce((sum, b) => sum + b.featureCount, 0).toLocaleString()} geopoints`
      );
    }

    if (scope.includeCanada && canadaProvinceFeatures.length > 0) {
      writeCanadaNamespaceIndexes({
        destRoot,
        provinceCatalogs: canadaProvinceCatalogs,
        provinceFeatures: canadaProvinceFeatures,
      });
    }

    if (includeUs) {
      writeGlobeNamespaceIndexes({
        destRoot,
        assets,
        countiesFeatures: cdnCountyFeatures,
        zipCodes,
        zctaSrc: zctaSrcPath && fs.existsSync(zctaSrcPath) ? zctaSrcPath : undefined,
        statesSrc: resolveShapesCdnStatesSrc(georefBuild),
        venueBrandSlugs,
        includeH3: includeH3Crosswalk,
        cityStateCatalogs,
        includeMarkets: includeMarkets && dmaMarketSlugs.length > 0,
        dmaMarketSlugs,
      });
    }

    const edgeRoutesPath = path.join(destRoot, '_edge', 'routes.json');
    const edgeRoutes = buildShapesCdnEdgeRoutes();
    ensureDir(path.dirname(edgeRoutesPath));
    writeJson(edgeRoutesPath, edgeRoutes);

    if (!skipGeoJsonGate && includeUs) {
      const buildGate = runGlobeGeoJsonGateForBuild(destRoot);
      assertGlobeGeoJsonGate(buildGate);
      console.log(`  ${c.dim('gate')}      ${buildGate.checked} shapes verified GeoJSON`);
    }

    const manifest = buildGlobeRootManifest(assets, builtAt, [], {
      includeVenues: Boolean(venuesSrc),
      includeMarkets: includeMarkets && dmaMarketSlugs.length > 0,
      includeUs: scope.includeUs,
      includeCanada: scope.includeCanada,
      includeH3: includeH3Crosswalk,
    });

    writeShapesCdnViewAssets(destRoot, { rootManifest: manifest });
    writeJson(path.join(destRoot, 'index.json'), manifest);

    const urlPreview = buildExportUrlPreview(manifest, countyFeatures, zipCodes, scope, canadaProvinceCatalogs.map((catalog) => catalog.state));
    writeJson(path.join(destRoot, 'urls.json'), urlPreview);
    console.log(
      `  ${c.dim('urls')}      ${urlPreview.totalUrls.toLocaleString()} paths → urls.json`
    );

    if (!skipGeoJsonGate) {
      const extraBrowseIndexes = [
        ...(h3Export.skipped ? [] : ['/cell/index.json']),
        ...(includeMarkets && dmaMarketSlugs.length > 0
          ? ['/markets/index.json', '/markets/dma/index.json', '/cell/layers/index.json']
          : []),
      ];
      assertShapesCdnBrowseIndexesExist(destRoot, extraBrowseIndexes, {
        requiredIndexes: resolveRequiredBrowseIndexes({
          includeUs,
          includeCanada: scope.includeCanada,
          includeZips: zipCodes.length > 0,
          includeCities: cityStateCatalogs.length > 0,
        }),
      });
      assertCanonicalBrowseUrlsInDist(destRoot);
      console.log(`  ${c.dim('gate')}      canonical browse URLs verified`);
    }


    const maptilerKey = resolveMaptilerKey();
    const skipMaptilerVerify = options.skipMaptilerVerify ?? false;
    if (maptilerKey && !skipMaptilerVerify) {
      const check = await verifyMaptilerAllowlist(maptilerKey);
      const requireAllowlist = options.requireMaptilerAllowlist ?? false;
      if (!check.ok && !check.server.warning?.startsWith('offline')) {
        const failed = check.allowlist.find((entry) => !entry.ok && entry.error);
        const message = `globe dist maptiler key verification failed${failed?.status ? ` (${failed.status})` : ''}${failed?.error ? `: ${failed.error}` : check.server.error ? `: ${check.server.error}` : ''}`;
        if (requireAllowlist) {
          throw new Error(message);
        }
        console.log(`  ${c.yellow('map')}       ${message}`);
        console.log(
          `  ${c.dim('map')}       in MapTiler → Allowed HTTP origins add mapto.link (no https://) for key ${maptilerKey.slice(0, 8)}…${maptilerKey.slice(-4)}`
        );
      }
      if (check.server.verified) {
        console.log(`  ${c.dim('map')}       maptiler key verified (set MAPTILER_KEY on Vercel)`);
      } else {
        const allowlisted = check.allowlist.find((entry) => entry.verified);
        if (allowlisted) {
          console.log(
            `  ${c.dim('map')}       maptiler key verified for ${allowlisted.host} (referrer allowlist)`
          );
        } else if (check.server.warning) {
          console.log(`  ${c.dim('map')}       ${check.server.warning}`);
        }
        for (const entry of check.allowlist) {
          if (entry.warning && !entry.verified) {
            console.log(`  ${c.dim('map')}       ${entry.host}: ${entry.warning}`);
          }
        }
      }
    } else if (maptilerKey) {
      console.log(`  ${c.dim('map')}       maptiler key loaded (verify skipped)`);
    }
    console.log(
      `  ${c.dim('view')}      /_view/shape.html${maptilerKey ? '' : c.dim('  (set MAPTILER_KEY on Vercel for tiles)')}`
    );
  }

  const manifest = buildGlobeRootManifest(assets, builtAt, [], {
    includeVenues: Boolean(venuesSrc),
    includeMarkets: includeMarkets && dmaMarketSlugs.length > 0,
    includeUs: scope.includeUs,
    includeCanada: scope.includeCanada,
    includeH3: includeH3Crosswalk,
  });

  return {
    manifest,
    urlPreview: buildExportUrlPreview(
      manifest,
      countyFeatures,
      zipCodes,
      scope,
      canadaProvinceCatalogs.map((catalog) => catalog.state)
    ),
  };
}

export type RunShapesCdnOptions = {
  dryRun?: boolean;
  publish?: boolean;
  preview?: boolean;
  includeMarkets?: boolean;
  skipMaptilerVerify?: boolean;
  requireMaptilerAllowlist?: boolean;
  skipGeorefEnsure?: boolean;
  skipUs?: boolean;
  canadaOnly?: boolean;
  /** Override Canada places root (default adapters/canada/data/places). */
  canadaPlacesSrc?: string;
  /** Wipe dist/ before export (default: preserve existing output). */
  cleanDist?: boolean;
};

export async function runShapesCdn(options: RunShapesCdnOptions = {}): Promise<void> {
  const publish = options.publish ?? false;
  const { resolveDistBuildScope: resolveScope } = await import('./dist-build-scope.js');
  const scope = resolveScope({
    skipUs: options.skipUs,
    canadaOnly: options.canadaOnly,
  });

  if (!options.dryRun && !options.skipGeorefEnsure && scope.includeUs) {
    const { ensureGeorefForCdn } = await import('./ensure-georef-for-cdn.js');
    await ensureGeorefForCdn();
  }

  const includeMarkets = (options.includeMarkets ?? true) && scope.includeUs;
  const scopeLabel = !scope.includeUs && scope.includeCanada
    ? 'Canada places only'
    : includeMarkets
      ? 'US + Canada shapes, DMA markets'
      : 'US + Canada shapes (no DMA markets)';
  printSectionBox('Globe dist', scopeLabel);

  if (scope.includeUs) {
    printAdapterSection('census', 'counties', 'georef compile');
  } else {
    printAdapterSection('canada', 'provinces', 'PR province/territory boundaries');
    printAdapterSection('canada', 'places', 'CSD municipal boundaries');
  }

  const { manifest, urlPreview } = await exportShapesCdn({
    dryRun: options.dryRun,
    includeMarkets,
    publish,
    skipUs: options.skipUs,
    canadaOnly: options.canadaOnly,
    canadaPlacesSrc: options.canadaPlacesSrc,
    cleanDist: options.cleanDist,
    skipMaptilerVerify: options.skipMaptilerVerify,
    requireMaptilerAllowlist: options.requireMaptilerAllowlist ?? publish,
  });

  printSectionDivider();
  printShapesCdnUrlPreview(urlPreview);
  console.log(
    `  ${c.cyan('shapes'.padEnd(18))}${manifest.assetCount} manifest assets, ${formatBytes(manifest.totalBytes)}`
  );

  if (!options.dryRun) {
    printGlobeAssetSummary(CDN_BUILD);
  }

  if (options.dryRun) {
    printSuccess(
'globe dist dry-run: census inputs present'
    );
    return;
  }

  console.log(`  ${c.dim('dist')}     ${c.green(shortPath(CDN_BUILD))}/`);
  console.log(`${' '.repeat(12)}${c.green('index.json')}${c.dim('  package manifest')}`);
  console.log(`${' '.repeat(12)}${c.green('urls.json')}${c.dim('  full url preview')}`);
  const browseCountry = !scope.includeUs && scope.includeCanada ? '/ca' : '/us';
  console.log(`${' '.repeat(12)}${c.green(browseCountry)}${c.dim('  country browse')}`);

  if (!publish) {
    printSuccess('globe dist build done');
    return;
  }

  console.log(`  ${c.dim('publish')}  vercel ${options.preview ? '' : '--prod '}→ globe`);
  deployShapesCdn({ production: !options.preview });
  printSuccess('globe deploy done');
}
