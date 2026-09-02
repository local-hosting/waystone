/**
 * Globe static host — hierarchical namespace, providers, manifests.
 *
 * URL shape: `/{country}/{branch}/…` (no `/globe` prefix)
 *   county, state, city, zip — flat under /{country}/ (geo only)
 *   DMA boundaries live on this host under /country/us/market/dma (Nielsen polygons)
 */

import type { GlobeCountry } from '../../src/types/country-taxonomy.js';

export type { GlobeCountry };

export type GlobeBranch = 'markets';

export type GlobeProviderKind = 'market';

/** Registered shape provider under a country (extensible). */
export type GlobeProvider = {
  id: string;
  kind: GlobeProviderKind;
  label: string;
  /** Path under country without leading slash, e.g. `country/us/market/dma`. */
  basePath: string;
  indexUrl: string;
};

export type GlobeAssetKind =
  | 'counties'
  | 'states'
  | 'market'
  | 'dma-bundle'
  | 'dma-r2-index'
  | 'dma-r2-cluster';

export type GlobeAssetEntry = {
  kind: GlobeAssetKind;
  country: GlobeCountry;
  /** Market provider id when kind is market (e.g. dma). */
  provider?: string;
  slug: string;
  /** Canonical public path. */
  url: string;
  bytes: number;
  name?: string;
};

/** Root CDN package id written to `/index.json` (`GlobeManifestV2.packageId`). */
export const SHAPES_CDN_PACKAGE_ID = 'shapes' as const;

export type GlobeManifestV2 = {
  version: 2;
  packageId: typeof SHAPES_CDN_PACKAGE_ID;
  builtAt: string;
  /** Public URL namespace root (`/`). */
  namespace: '/';
  /** Country browse entry (default US). */
  browseIndex: string;
  defaultCountry: GlobeCountry;
  providers: GlobeProvider[];
  /** Top-level paths to browse from the package root. */
  children?: GlobeNavNode[];
  /** Dissolved state boundaries for default-country map preview. */
  geometry?: string;
  assetCount: number;
  totalBytes: number;
};

/** Build-time inventory of exported shards; not written to public `/index.json`. */
export type GlobeBuildInventory = GlobeAssetEntry[];

export type GlobeNavNode = {
  id: string;
  label: string;
  url: string;
  index?: string;
  description?: string;
};

export type GlobeIndex = {
  version: 1;
  title: string;
  url: string;
  children?: GlobeNavNode[];
  providers?: GlobeProvider[];
  /** Bulk state/province outline shard for map preview. */
  geometry?: string;
};

export type GlobeCatalogEntry = {
  slug: string;
  name?: string;
  url: string;
  bytes?: number;
  region?: string;
};

export type GlobeCatalogIndex = {
  version: 1;
  label: string;
  count: number;
  entries: GlobeCatalogEntry[];
};

export type GlobeMarketMeta = {
  slug: string;
  name: string;
};

export type GlobeStateEntry = {
  code: string;
  fips: string;
  name: string;
  url: string;
  index: string;
  countyCount: number;
  /** Dissolved state boundary shard (`/us/state/{code}.json`). */
  geometry?: string;
};

export type GlobeStatesIndex = {
  version: 1;
  country: GlobeCountry;
  count: number;
  states: GlobeStateEntry[];
};

export type GlobeStateDetailIndex = {
  version: 1;
  country: GlobeCountry;
  state: string;
  fips: string;
  geometry?: string;
  counties: { fips: string; name: string; url: string }[];
  /** Child layer catalogs (e.g. city list for a US state). */
  children?: GlobeNavNode[];
};
