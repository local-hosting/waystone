/** County climate normals — catalog + regional GeoJSON shards. */

import type { GeorefUsRegionId } from '../../types/georef-regions.js';

export type WeatherCountyProperties = {
  fips: string;
  dmaSlug: string;
  avgHighF: number;
  avgLowF: number;
  precipIn: number;
};

export type WeatherFeature = {
  type: 'Feature';
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
  properties: WeatherCountyProperties;
};

export type WeatherFeatureCollection = {
  type: 'FeatureCollection';
  features: WeatherFeature[];
};

export type WeatherRegionPayloadV1 = WeatherFeatureCollection & {
  regionId: GeorefUsRegionId;
  vintage: string;
};

export interface WeatherCatalogV1 {
  packageId: 'weather-conus';
  version: number;
  vintage: string;
  description: string;
  dependsOn: ['georef-conus'];
  deliveryUnit: 'admin1';
  source: 'county-normals';
  lockerKeys: {
    catalog: string;
    region: string;
    state?: string;
  };
  states?: string[];
  stateCountyCount?: Record<string, number>;
  regions: Record<string, number>;
  regionIds: GeorefUsRegionId[];
  regionCount: number;
  featureCount: number;
}


export type WeatherCountyAttrs = WeatherCountyProperties;

export type WeatherStateAttrsV1 = {
  state: string;
  vintage: string;
  counties: Record<string, WeatherCountyAttrs>;
};
