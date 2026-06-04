/**
 * Globe CDN — hierarchical namespace, providers, manifests.
 *
 * URL shape: `/{country}/{branch}/…` (no `/globe` prefix)
 *   counties, states, zip — flat under /{country}/
 *   markets/{provider}/… — provider-specific regions
 */

export type GlobeCdnCountry = 'us';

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

export type GlobeCdnAssetKind = 'counties' | 'market';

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
  /** Alternate URL paths (same content). */
  aliases?: string[];
};

export type GlobeCdnManifestV2 = {
  version: 2;
  packageId: 'globe';
  builtAt: string;
  /** Public URL namespace root (`/`). */
  namespace: '/';
  /** Country browse entry (default US). */
  browseIndex: '/us/index';
  aliases: '/aliases';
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
  aliases?: string;
};

export type GlobeCdnCatalogEntry = {
  slug: string;
  name?: string;
  url: string;
  aliases?: string[];
  bytes?: number;
};

export type GlobeCdnCatalogIndex = {
  version: 1;
  label: string;
  count: number;
  entries: GlobeCdnCatalogEntry[];
};

export type GlobeCdnAliasesMap = {
  version: 1;
  /** Friendly path → canonical path. */
  map: Record<string, string>;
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
  counties: { fips: string; name: string; url: string; dmaSlug?: string }[];
  markets: string[];
};
