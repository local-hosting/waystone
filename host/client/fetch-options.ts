import type { GlobeCdnCountry } from '../types/globe-cdn.js';

export type GlobeCdnFetchOptions = {
  baseUrl?: string;
  init?: RequestInit;
  /** Country namespace for place shards (default `us`). */
  country?: GlobeCdnCountry;
};
