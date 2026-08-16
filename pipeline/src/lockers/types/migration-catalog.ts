/** Census B07003 county migration heatmap — catalog + regional GeoJSON shards. */

import type { GeorefUsRegionId } from '../../types/georef-regions.js';

export type MigrationCountyProperties = {
  fips: string;
  dmaSlug: string;
  migrationScore: number;
  pop: number;
  rate: number;
  inbound: number;
};

export type MigrationFeature = {
  type: 'Feature';
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
  properties: MigrationCountyProperties;
};

export type MigrationFeatureCollection = {
  type: 'FeatureCollection';
  features: MigrationFeature[];
};

export type MigrationRegionPayloadV1 = MigrationFeatureCollection & {
  regionId: GeorefUsRegionId;
  vintage: string;
};

export interface MigrationCatalogV1 {
  packageId: 'migration-conus';
  version: number;
  vintage: string;
  description: string;
  dependsOn: ['georef-conus'];
  deliveryUnit: 'admin1';
  source: 'census-b07003';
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


export type MigrationCountyAttrs = MigrationCountyProperties;

export type MigrationStateAttrsV1 = {
  state: string;
  vintage: string;
  counties: Record<string, MigrationCountyAttrs>;
};
