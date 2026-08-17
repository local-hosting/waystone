/**
 * Globe static host — hierarchical namespace, providers, manifests.
 *
 * URL shape: `/{country}/{branch}/…` (no `/globe` prefix)
 *   county, state, city, zip — flat under /{country}/ (geo only)
 *   DMA boundaries and catalogs live on platform lockers, not this host
 */

export type GlobeCountry = 'us' | 'ca';

export type GlobeBranch = 'markets';

export type GlobeProviderKind = 'market';

/** Registered shape provider under a country (extensible). */
export type GlobeProvider = {
  id: string;
  kind: GlobeProviderKind;
  label: string;
  /** Path under country without leading slash, e.g. `markets/dma`. */
  basePath: string;
  indexUrl: string;
};

export type GlobeAssetKind =
  | 'counties'
  | 'states'
  | 'market'
  | 'venue-geopoints'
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

export type GlobeManifestV2 = {
  version: 2;
  packageId: 'globe';
  builtAt: string;
  /** Public URL namespace root (`/`). */
  namespace: '/';
  /** Country browse entry (default US). */
  browseIndex: '/us';
  defaultCountry: GlobeCountry;
  providers: GlobeProvider[];
  /** Top-level paths to browse from the package root. */
  children?: GlobeNavNode[];
  /** Dissolved state boundaries for default-country map preview. */
  geometry?: string;
  assetCount: number;
  totalBytes: number;
  assets: GlobeAssetEntry[];
};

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
  /** Child layer catalogs (e.g. census subdivisions for Canadian provinces). */
  children?: GlobeNavNode[];
};
