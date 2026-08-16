/**
 * Globe CDN — hierarchical namespace, providers, manifests.
 *
 * URL shape: `/{country}/{branch}/…` (no `/globe` prefix)
 *   county, state, city, zip — flat under /{country}/ (geo only)
 *   DMA boundaries and catalogs live on platform lockers, not CDN
 */

export type GlobeCdnCountry = 'us' | 'ca';

export type GlobeCdnBranch = 'markets';

export type GlobeCdnProviderKind = 'market';

/** Registered shape provider under a country (extensible). */
export type GlobeCdnProvider = {
  id: string;
  kind: GlobeCdnProviderKind;
  label: string;
  /** Path under country without leading slash, e.g. `markets/dma`. */
  basePath: string;
  indexUrl: string;
};

export type GlobeCdnAssetKind =
  | 'counties'
  | 'states'
  | 'market'
  | 'venue-geopoints'
  | 'dma-bundle'
  | 'dma-r2-index'
  | 'dma-r2-cluster';

export type GlobeCdnAssetEntry = {
  kind: GlobeCdnAssetKind;
  country: GlobeCdnCountry;
  /** Market provider id when kind is market (e.g. dma). */
  provider?: string;
  slug: string;
  /** Canonical public path. */
  url: string;
  bytes: number;
  name?: string;
};

export type GlobeCdnManifestV2 = {
  version: 2;
  packageId: 'globe';
  builtAt: string;
  /** Public URL namespace root (`/`). */
  namespace: '/';
  /** Country browse entry (default US). */
  browseIndex: '/us';
  defaultCountry: GlobeCdnCountry;
  providers: GlobeCdnProvider[];
  /** Top-level paths to browse from the package root. */
  children?: GlobeCdnNavNode[];
  assetCount: number;
  totalBytes: number;
  assets: GlobeCdnAssetEntry[];
};

export type GlobeCdnNavNode = {
  id: string;
  label: string;
  url: string;
  index?: string;
  description?: string;
};

export type GlobeCdnIndex = {
  version: 1;
  title: string;
  url: string;
  children?: GlobeCdnNavNode[];
  providers?: GlobeCdnProvider[];
};

export type GlobeCdnCatalogEntry = {
  slug: string;
  name?: string;
  url: string;
  bytes?: number;
  region?: string;
};

export type GlobeCdnCatalogIndex = {
  version: 1;
  label: string;
  count: number;
  entries: GlobeCdnCatalogEntry[];
};


export type GlobeCdnMarketMeta = {
  slug: string;
  name: string;
};

export type GlobeCdnStateEntry = {
  code: string;
  fips: string;
  name: string;
  url: string;
  index: string;
  countyCount: number;
  /** Dissolved state boundary shard (`/us/state/{code}.json`). */
  geometry?: string;
};

export type GlobeCdnStatesIndex = {
  version: 1;
  country: GlobeCdnCountry;
  count: number;
  states: GlobeCdnStateEntry[];
};

export type GlobeCdnStateDetailIndex = {
  version: 1;
  country: GlobeCdnCountry;
  state: string;
  fips: string;
  geometry?: string;
  counties: { fips: string; name: string; url: string }[];
};
