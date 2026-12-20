/**
 * Overture Maps `places` theme feature shapes (GeoJSON encoding of the GERS schema).
 */

import type { ServiceConfig } from '@local-hosting/waystone/service/types';

export interface OvertureProviderConfig extends ServiceConfig {
  /** Places endpoint returning an Overture places FeatureCollection (absolute or same-origin path). */
  placesUrl?: string;
}

export interface OvertureNames {
  primary?: string;
}

export interface OvertureCategories {
  primary?: string;
  alternate?: string[] | null;
}

export interface OvertureAddress {
  freeform?: string | null;
  locality?: string | null;
  region?: string | null;
  postcode?: string | null;
  country?: string | null;
}

export interface OverturePlaceProperties {
  id?: string;
  names?: OvertureNames | null;
  categories?: OvertureCategories | null;
  confidence?: number;
  websites?: string[] | null;
  phones?: string[] | null;
  brand?: { names?: OvertureNames | null } | null;
  addresses?: OvertureAddress[] | null;
}

export interface OverturePlaceFeature {
  type?: 'Feature';
  id?: string;
  geometry?: { type?: string; coordinates?: number[] } | null;
  properties?: OverturePlaceProperties | null;
}

export interface OverturePlacesResponse {
  type?: 'FeatureCollection';
  features?: OverturePlaceFeature[];
}
