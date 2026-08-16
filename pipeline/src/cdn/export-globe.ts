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
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { formatBytes, printSuccess, shortPath } from '../pipeline/log.js';
import {
  printAdapterSection,
  printSectionBox,
  printSectionDivider,
} from '../pipeline/section-box.js';
import { c } from '../pipeline/terminal-color.js';
import { CDN_BUILD, GEOREF_BUILD } from '../paths.js';
import { ensureDir, writeJson } from '../fs/io.js';
import { deployGlobeCdn } from './deploy.js';
import { syncGlobeCdnEdgeLib } from './sync-edge-lib.js';
import { resolveGlobeCdnCountiesSrc } from './counties-source.js';
import type { CountyFeature } from '../types/county-feature.js';
import type { GlobeCdnAssetEntry, GlobeCdnManifestV2 } from '@corio-platforms/globe-static/types';
import {
  buildGlobeRootManifest,
  writeGlobeNamespaceIndexes,
} from './globe-namespace.js';
import { buildGlobeCdnEdgeRoutes } from '@corio-platforms/globe-static/edge';
import { buildStateIndexesFromCounties } from './states-index.js';
import { toCdnCountyCollection } from './county-cdn-feature.js';
import { readDmaRegionMap } from '../georef/dma-region.js';
import { buildCdnStatesCollection } from './state-cdn-feature.js';
import { readStateFeatures, resolveGlobeCdnStatesSrc } from './states-source.js';
import { exportStateBoundaries } from './export-state-boundaries.js';
import { exportCellLayerBundles } from './export-cell-layers.js';
import {
  buildGlobeCdnUrlPreview,
  printGlobeCdnUrlPreview,
  type GlobeCdnUrlPreview,
} from './globe-url-preview.js';

export { buildGlobeCdnUrlPreview, printGlobeCdnUrlPreview } from './globe-url-preview.js';
export type { GlobeCdnUrlPreview, GlobeCdnUrlPreviewGroup } from './globe-url-preview.js';
import {
  exportVenueGeopoints,
  resolvePlacesDataVenuesDir,
} from './export-venue-geopoints.js';
import { exportH3Crosswalk } from './export-h3-crosswalk.js';
import { writeGlobeCdnViewAssets, resolveMaptilerKey } from './write-view-assets.js';
import { verifyMaptilerAllowlist } from './verify-maptiler-key.js';
import {
  assertGlobeCdnGeoJsonGate,
  runGlobeCdnGeoJsonGateForBuild,
  runGlobeCdnGeoJsonGateForSources,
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
  buildGlobeCdnBuildPlan,
  printGlobeCdnBuildPlan,
} from './globe-cdn-build-plan.js';
import { printGlobeCdnAssetSummary } from './globe-cdn-asset-summary.js';
import {
  globeDmaMarketShapeUrl,
  globeProviderRelPath,
  NIELSEN_DMA_PROVIDER,
} from '@corio-platforms/globe-static/paths/node';
import { assertGlobeCdnBrowseIndexesExist } from './validate-browse-indexes.js';
import {
  globeCountiesBulkUrl,
  globeCountryRelPath,
  globeVenueGeopointsUrl,
} from '@corio-platforms/globe-static/paths/node';

export type ExportGlobeCdnOptions = {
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
};

export type ExportGlobeCdnResult = {
  manifest: GlobeCdnManifestV2;
  urlPreview: GlobeCdnUrlPreview;
};

function clearDir(dir: string): void {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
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
  manifest: GlobeCdnManifestV2,
  countyFeatures: CountyFeature[],
  zipCodes: string[]
): GlobeCdnUrlPreview {
  return buildGlobeCdnUrlPreview({
    manifest,
    countyFips: collectCountyFips(countyFeatures),
    stateCodes: collectStateCodes(countyFeatures),
    zipCodes,
  });
}

function collectDmaMarketAssets(
  destRoot: string,
  dryRun: boolean
): { assets: GlobeCdnAssetEntry[]; slugs: string[] } {
  const shapes = listNielsenDmaShapes(nielsenAdapterPaths.data);
  const assets: GlobeCdnAssetEntry[] = [];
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


export async function exportGlobeCdn(
  options: ExportGlobeCdnOptions = {}
): Promise<ExportGlobeCdnResult> {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  const destRoot = options.destRoot ?? CDN_BUILD;
  const dryRun = options.dryRun ?? false;
  const includeVenues = options.includeVenues ?? false;
  const includeMarkets = options.includeMarkets ?? true;
  const venuesSrc = includeVenues
    ? (options.placesDataVenuesDir ?? resolvePlacesDataVenuesDir())
    : null;

  const countiesSrc = (() => {
    if (options.countiesSrc) {
      if (!fs.existsSync(options.countiesSrc)) {
        throw new Error(`cdn export: missing ${options.countiesSrc}`);
      }
      return options.countiesSrc;
    }
    return resolveGlobeCdnCountiesSrc(georefBuild);
  })();


  const skipGeoJsonGate = options.skipGeoJsonGate ?? false;
  if (!skipGeoJsonGate) {
    const sourceGate = runGlobeCdnGeoJsonGateForSources({
      countiesFile: countiesSrc,
    });
    assertGlobeCdnGeoJsonGate(sourceGate);
  }

  const buildPlan = buildGlobeCdnBuildPlan({
    includeMarkets,
    includeVenues,
    dryRun,
    publish: options.publish,
  });
  printGlobeCdnBuildPlan(buildPlan);

  const countyFeatures = readCountyFeatures(countiesSrc);
  const dmaRegionBySlug = readDmaRegionMap(path.join(georefBuild, 'crosswalks'));
  const cdnCountyFeatures = toCdnCountyCollection(countyFeatures, { dmaRegionBySlug }).features;
  let zipCodes: string[] = [];
  let dmaMarketSlugs: string[] = [];
  const assets: GlobeCdnAssetEntry[] = [];
  const builtAt = new Date().toISOString();

  const countiesUrl = globeCountiesBulkUrl();

  if (dryRun) {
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
    clearDir(destRoot);
    ensureDir(destRoot);

    const countiesDir = path.join(destRoot, globeCountryRelPath('us', 'county'));
    const indexesDir = path.join(destRoot, globeCountryRelPath('us', 'indexes'));
    ensureDir(indexesDir);
    writeJson(path.join(indexesDir, 'counties.json'), toCdnCountyCollection(countyFeatures, { dmaRegionBySlug }));
    const statesSrc = resolveGlobeCdnStatesSrc(georefBuild);
    const statesCollection = buildCdnStatesCollection(readStateFeatures(statesSrc));
    const stateExport = exportStateBoundaries({ destRoot, statesCollection });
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

    const zctaSrc = options.zctaSrc ?? censusAdapterPaths.zctaAll;
    if (fs.existsSync(zctaSrc)) {
      const zipExport = exportCensusZips({
        zctaSrc,
        destDir: path.join(destRoot, globeCountryRelPath('us', 'zip')),
      });
      zipCodes = zipExport.zipCodes;
      if (zipExport.zipCount > 0) {
        logZipExport(zipExport.zipCount);
      }
    } else {
      console.warn(
        `  ${c.dim('zip')}     skipped — ingest ZCTA shapes (yarn geo sync tiger-zcta)`
      );
    }

    let cityStateCatalogs: import('./export-census-places.js').StatePlaceCatalog[] = [];
    if (fs.existsSync(censusAdapterPaths.places)) {
      const placeExport = exportCensusPlaces({ destRoot, writeBulk: true });
      cityStateCatalogs = placeExport.stateCatalogs;
      if (placeExport.totalPlaces > 0) {
        logCityExport(placeExport.totalPlaces, placeExport.stateCatalogs);
      }
    } else {
      console.warn(
        `  ${c.dim('city')}    skipped — ingest places (yarn geo sync tiger-place --all)`
      );
    }

    let venueBrandSlugs: string[] = [];
    if (venuesSrc) {
      const venueExport = exportVenueGeopoints({ sourceDir: venuesSrc, destRoot });
      assets.push(...venueExport.assets);
      venueBrandSlugs = venueExport.brands.map((brand) => brand.slug);
      console.log(
        `  ${c.dim('venues')}    ${venueExport.brands.length} brands, ${venueExport.geotypes.length} types, ${venueExport.brands.reduce((sum, b) => sum + b.featureCount, 0).toLocaleString()} geopoints`
      );
    }

    const h3Export = exportH3Crosswalk({ destRoot, georefBuild });
    if (!h3Export.skipped) {
      logH3CrosswalkExport(h3Export);
    } else {
      console.warn(
        `  ${c.dim('cell')}    skipped — run georef crosswalk (yarn geo build georef-conus)`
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

    writeGlobeNamespaceIndexes({
      destRoot,
      assets,
      countiesFeatures: cdnCountyFeatures,
      zipCodes,
      venueBrandSlugs,
      includeH3: !h3Export.skipped,
      cityStateCatalogs,
      includeMarkets: includeMarkets && dmaMarketSlugs.length > 0,
      dmaMarketSlugs,
    });

    const edgeRoutesPath = path.join(destRoot, '_edge', 'routes.json');
    const edgeRoutes = buildGlobeCdnEdgeRoutes();
    ensureDir(path.dirname(edgeRoutesPath));
    writeJson(edgeRoutesPath, edgeRoutes);

    if (!skipGeoJsonGate) {
      const buildGate = runGlobeCdnGeoJsonGateForBuild(destRoot);
      assertGlobeCdnGeoJsonGate(buildGate);
      console.log(`  ${c.dim('gate')}      ${buildGate.checked} shapes verified GeoJSON`);
    }

    const manifest = buildGlobeRootManifest(assets, builtAt, [], {
      includeVenues: Boolean(venuesSrc),
      includeMarkets: includeMarkets && dmaMarketSlugs.length > 0,
    });

    writeGlobeCdnViewAssets(destRoot, { rootManifest: manifest });
    writeJson(path.join(destRoot, 'index.json'), manifest);

    const urlPreview = buildExportUrlPreview(manifest, countyFeatures, zipCodes);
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
      assertGlobeCdnBrowseIndexesExist(destRoot, extraBrowseIndexes);
    }

    const edgeLibDir = syncGlobeCdnEdgeLib();
    console.log(`  ${c.dim('edge')}      ${shortPath(edgeLibDir)} synced for Vercel middleware`);

    const maptilerKey = resolveMaptilerKey();
    const skipMaptilerVerify = options.skipMaptilerVerify ?? false;
    if (maptilerKey && !skipMaptilerVerify) {
      const check = await verifyMaptilerAllowlist(maptilerKey);
      const requireAllowlist = options.requireMaptilerAllowlist ?? false;
      if (!check.ok && !check.server.warning?.startsWith('offline')) {
        const failed = check.allowlist.find((entry) => !entry.ok && entry.error);
        const message = `globe cdn maptiler key verification failed${failed?.status ? ` (${failed.status})` : ''}${failed?.error ? `: ${failed.error}` : check.server.error ? `: ${check.server.error}` : ''}`;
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
  });

  return {
    manifest,
    urlPreview: buildExportUrlPreview(manifest, countyFeatures, zipCodes),
  };
}

export type RunGlobeCdnOptions = {
  dryRun?: boolean;
  publish?: boolean;
  preview?: boolean;
  includeMarkets?: boolean;
  skipMaptilerVerify?: boolean;
  requireMaptilerAllowlist?: boolean;
  skipGeorefEnsure?: boolean;
};

export async function runGlobeCdn(options: RunGlobeCdnOptions = {}): Promise<void> {
  const publish = options.publish ?? false;

  if (!options.dryRun && !options.skipGeorefEnsure) {
    const { ensureGeorefForCdn } = await import('./ensure-georef-for-cdn.js');
    await ensureGeorefForCdn();
  }

  const includeMarkets = options.includeMarkets ?? true;
  printSectionBox(
    'Globe CDN',
    includeMarkets ? 'geo + DMA markets' : 'geo only (--no-markets)'
  );

  printAdapterSection('census', 'counties', 'georef compile');


  const { manifest, urlPreview } = await exportGlobeCdn({
    dryRun: options.dryRun,
    includeMarkets,
    publish,
    skipMaptilerVerify: options.skipMaptilerVerify,
    requireMaptilerAllowlist: options.requireMaptilerAllowlist ?? publish,
  });

  printSectionDivider();
  printGlobeCdnUrlPreview(urlPreview);
  console.log(
    `  ${c.cyan('shapes'.padEnd(18))}${manifest.assetCount} manifest assets, ${formatBytes(manifest.totalBytes)}`
  );

  if (!options.dryRun) {
    printGlobeCdnAssetSummary(CDN_BUILD);
  }

  if (options.dryRun) {
    printSuccess(
'globe cdn dry-run: census inputs present'
    );
    return;
  }

  console.log(`  ${c.dim('build')}     ${c.green(shortPath(CDN_BUILD))}/`);
  console.log(`${' '.repeat(12)}${c.green('index.json')}${c.dim('  package manifest')}`);
  console.log(`${' '.repeat(12)}${c.green('urls.json')}${c.dim('  full url preview')}`);
  console.log(`${' '.repeat(12)}${c.green('/us')}${c.dim('  country browse')}`);

  if (!publish) {
    printSuccess('globe cdn export done');
    return;
  }

  console.log(`  ${c.dim('publish')}  vercel ${options.preview ? '' : '--prod '}→ globe`);
  deployGlobeCdn({ production: !options.preview });
  printSuccess('globe cdn publish done');
}
