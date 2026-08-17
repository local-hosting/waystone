/**
 * Globe CDN URL preview — catalogs, shapes, edge routes for export output.
 */

import type { GlobeManifestV2 } from '../../../host/types/globe.js';
import {
  GLOBE_CDN_SHORT_ALIAS_REWRITES,
  type EdgePatternRewrite,
} from '../../../host/edge/index.js';
import {
  globeAdminCitiesIndexUrl,
  globeCountiesBulkUrl,
  globeStatesBulkUrl,
  globeStateShapeUrl,
  globeAdminStateCitiesIndexUrl,
  globeStateCitiesBulkUrl,
  globeStateCitiesCatalogUrl,
  globeAdminStateIndexUrl,
  globeAdminStatesIndexUrl,
  globeAdminZipIndexUrl,
  globeCountiesMigrationUrl,
  globeCountryUrl,
  globeCountyShapeUrl,
  globeMarketIndexUrl,
  globeMarketsIndexUrl,
  globeVenueTypesCatalogUrl,
  globeVenuesIndexUrl,
  globePlaceShapeUrl,
  globeZipShapeUrl,
  NIELSEN_DMA_PROVIDER,
} from '../../../host/paths-node.js';
import { c } from '../pipeline/terminal-color.js';

const SHAPE_SAMPLE_LIMIT = 3;

export type GlobeCdnUrlPreviewScope = {
  includeUs?: boolean;
  includeCanada?: boolean;
  canadaProvinceCodes?: string[];
};

export type GlobeCdnUrlPreviewGroup = {
  id: string;
  label: string;
  urls: string[];
  pattern?: string;
};

export type GlobeCdnUrlPreview = {
  version: 1;
  builtAt: string;
  groups: GlobeCdnUrlPreviewGroup[];
  shortcuts: EdgePatternRewrite[];
  totalUrls: number;
};

function uniqueSorted(urls: string[]): string[] {
  return [...new Set(urls)].sort((a, b) => a.localeCompare(b));
}

function shapeGroup(
  id: string,
  label: string,
  pattern: string,
  urls: string[]
): GlobeCdnUrlPreviewGroup {
  return {
    id,
    label,
    pattern,
    urls: uniqueSorted(urls),
  };
}

function pushUsUrlPreviewGroups(
  groups: GlobeCdnUrlPreviewGroup[],
  manifest: GlobeManifestV2,
  countyFips: string[],
  stateCodes: string[],
  zipCodes: string[]
): void {
  groups.push({
    id: 'country',
    label: 'Country browse',
    urls: uniqueSorted([
      manifest.browseIndex,
      `${manifest.browseIndex}.json`,
      globeCountryUrl('us'),
      globeCountryUrl('us', 'index'),
      globeCountryUrl('us', 'index.json'),
    ]),
  });

  groups.push({
    id: 'county-catalog',
    label: 'County catalogs',
    urls: uniqueSorted([
      globeCountryUrl('us', 'layer', 'county'),
      globeCountryUrl('us', 'layer', 'county', 'index'),
      globeCountryUrl('us', 'layer', 'county', 'index.json'),
      globeCountiesBulkUrl(),
      globeStatesBulkUrl(),
      globeCountiesMigrationUrl(),
    ]),
  });

  if (countyFips.length > 0) {
    groups.push(
      shapeGroup(
        'county-shapes',
        'County shapes',
        '/us/county/{fips}',
        countyFips.map((fips) => globeCountyShapeUrl(fips))
      )
    );
  }

  groups.push(
    shapeGroup(
      'state-shapes',
      'State shapes',
      '/us/state/{code}.json',
      uniqueSorted([
        globeStatesBulkUrl(),
        ...stateCodes.map((code) => globeStateShapeUrl(code)),
      ])
    )
  );

  groups.push({
    id: 'state-catalog',
    label: 'State catalogs',
    urls: uniqueSorted([
      globeAdminStatesIndexUrl(),
      globeAdminStatesIndexUrl(),
      `${globeAdminStatesIndexUrl()}.json`,
      ...stateCodes.flatMap((code) => [
        globeCountryUrl('us', 'state', code),
        globeAdminStateIndexUrl(code),
        `${globeAdminStateIndexUrl(code)}.json`,
      ]),
    ]),
  });

  groups.push({
    id: 'city-catalog',
    label: 'City catalogs',
    urls: uniqueSorted([
      globeAdminCitiesIndexUrl(),
      globeAdminCitiesIndexUrl(),
      `${globeAdminCitiesIndexUrl()}.json`,
      ...stateCodes.flatMap((code) => [
        globeStateCitiesCatalogUrl(code),
        globeStateCitiesBulkUrl(code),
        globeStateCitiesCatalogUrl(code),
      ]),
    ]),
  });

  groups.push({
    id: 'zip-catalog',
    label: 'ZIP catalog',
    urls: uniqueSorted([
      globeAdminZipIndexUrl(),
      globeAdminZipIndexUrl(),
      `${globeAdminZipIndexUrl()}.json`,
    ]),
  });

  if (zipCodes.length > 0) {
    groups.push(
      shapeGroup(
        'zip-shapes',
        'ZIP shapes',
        '/us/zip/{zip}',
        zipCodes.map((zip) => globeZipShapeUrl(zip))
      )
    );
  }

}

function pushCanadaUrlPreviewGroups(
  groups: GlobeCdnUrlPreviewGroup[],
  canadaProvinceCodes: string[]
): void {
  groups.push({
    id: 'country',
    label: 'Country browse',
    urls: uniqueSorted([
      globeCountryUrl('ca'),
      `${globeCountryUrl('ca')}.json`,
      globeCountryUrl('ca', 'index'),
      globeCountryUrl('ca', 'index.json'),
    ]),
  });

  groups.push({
    id: 'city-catalog',
    label: 'Cities',
    urls: uniqueSorted([
      globeAdminCitiesIndexUrl('ca'),
      `${globeAdminCitiesIndexUrl('ca')}/index.json`,
      `${globeAdminCitiesIndexUrl('ca')}.json`,
      ...canadaProvinceCodes.flatMap((code) => [
        globeStateCitiesCatalogUrl(code, 'ca'),
      ]),
    ]),
  });

  if (canadaProvinceCodes.length > 0) {
    groups.push(
      shapeGroup(
        'place-shapes',
        'CSD shapes',
        '/ca/{province|territory}/{code}/city/{slug}',
        canadaProvinceCodes.map((code) => globePlaceShapeUrl(code, 'sample', 'ca'))
      )
    );
  }
}

export function buildGlobeCdnUrlPreview(options: {
  manifest: GlobeManifestV2;
  countyFips?: string[];
  stateCodes?: string[];
  zipCodes?: string[];
  scope?: GlobeCdnUrlPreviewScope;
}): GlobeCdnUrlPreview {
  const {
    manifest,
    countyFips = [],
    stateCodes = [],
    zipCodes = [],
    scope = {},
  } = options;
  const includeUs = scope.includeUs ?? true;
  const includeCanada = scope.includeCanada ?? false;
  const canadaProvinceCodes = scope.canadaProvinceCodes ?? [];
  const groups: GlobeCdnUrlPreviewGroup[] = [];

  groups.push({
    id: 'root',
    label: 'Package root',
    urls: uniqueSorted([
      '/',
      '/index.json',
      '/index.html',
      '/_view/shape.html',
      '/_view/browse.html',
      '/_view/config.json',
      '/_edge/routes.json',
    ]),
  });

  if (includeUs) {
    pushUsUrlPreviewGroups(groups, manifest, countyFips, stateCodes, zipCodes);
  }

  if (includeCanada) {
    pushCanadaUrlPreviewGroups(groups, canadaProvinceCodes);
  }

  const marketAssets = manifest.assets.filter((asset) => asset.kind === 'market');
  if (marketAssets.length > 0) {
    groups.push({
      id: 'markets-catalog',
      label: 'Markets catalogs',
      urls: uniqueSorted([
        globeMarketsIndexUrl(),
        `${globeMarketsIndexUrl()}.json`,
        globeMarketIndexUrl(NIELSEN_DMA_PROVIDER),
        `${globeMarketIndexUrl(NIELSEN_DMA_PROVIDER)}.json`,
      ]),
    });
    const marketSlugAssets = marketAssets;
    if (marketSlugAssets.length > 0) {
      groups.push(
        shapeGroup(
          'market-shapes',
          'Market shapes',
          '/markets/dma/{slug}',
          marketSlugAssets.map((asset) => asset.url)
        )
      );
    }
  }

  const venueAssets = manifest.assets.filter((asset) => asset.kind === 'venue-geopoints');
  if (venueAssets.length > 0) {
    groups.push({
      id: 'venues-catalog',
      label: 'Venue catalogs',
      urls: uniqueSorted([
        globeVenuesIndexUrl(),
        `${globeVenuesIndexUrl()}.json`,
        globeVenueTypesCatalogUrl(),
      ]),
    });
    groups.push({
      id: 'venue-assets',
      label: 'Venue type + H3 assets',
      urls: uniqueSorted(venueAssets.map((asset) => asset.url)),
    });
  }

  const bulkAssets = manifest.assets
    .filter((asset) => asset.kind === 'counties')
    .map((asset) => asset.url);
  if (bulkAssets.length > 0) {
    groups.push({
      id: 'manifest-assets',
      label: 'Manifest bulk assets',
      urls: uniqueSorted(bulkAssets),
    });
  }

  const totalUrls = groups.reduce((sum, group) => sum + group.urls.length, 0);

  return {
    version: 1,
    builtAt: manifest.builtAt,
    groups,
    shortcuts: includeUs ? GLOBE_CDN_SHORT_ALIAS_REWRITES : [],
    totalUrls,
  };
}

function formatRewrite(rule: EdgePatternRewrite): string {
  return `${rule.source} → ${rule.destination}`;
}

function printGroup(group: GlobeCdnUrlPreviewGroup): void {
  const count = group.urls.length;
  const countLabel = count.toLocaleString();
  const header = group.pattern
    ? `${group.label} (${countLabel}) · ${group.pattern}`
    : `${group.label} (${countLabel})`;
  console.log(`  ${c.cyan(group.id.padEnd(18))}${header}`);

  const isLargeShapeGroup = Boolean(group.pattern) && count > SHAPE_SAMPLE_LIMIT;
  const urls = isLargeShapeGroup ? group.urls.slice(0, SHAPE_SAMPLE_LIMIT) : group.urls;

  for (const url of urls) {
    console.log(`${' '.repeat(20)}${c.green('GET ')}${url}`);
  }

  if (isLargeShapeGroup) {
    console.log(
      `${' '.repeat(20)}${c.dim(`… ${(count - SHAPE_SAMPLE_LIMIT).toLocaleString()} more in urls.json`)}`
    );
  }
}

export function printGlobeCdnUrlPreview(preview: GlobeCdnUrlPreview): void {
  console.log(`  ${c.cyan('urls'.padEnd(18))}${preview.totalUrls.toLocaleString()} public paths`);

  for (const group of preview.groups) {
    printGroup(group);
  }

  if (preview.shortcuts.length > 0) {
    console.log(`  ${c.cyan('shortcuts'.padEnd(18))}${preview.shortcuts.length} root aliases`);
    for (const rule of preview.shortcuts) {
      console.log(`${' '.repeat(20)}${c.dim(formatRewrite(rule))}`);
    }
    console.log(
      `${' '.repeat(20)}${c.dim('/county/{fips} → /us/county/{fips}  (five-digit FIPS)')}`
    );
  }
}
