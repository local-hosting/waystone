import type { GlobeCountry } from '../types/globe.js';

export type ShapesCdnFetchOptions = {
  baseUrl?: string;
  init?: RequestInit;
  /** Country namespace for place shards (default `us`). */
  country?: GlobeCountry;
};
