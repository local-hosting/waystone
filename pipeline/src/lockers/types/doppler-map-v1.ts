/**
 * Doppler composed map — platform locker payload (maps-catalog + maps-{mapId} shards).
 *
 * Future app-links milestone may populate `futureDeepLink` in meta — never as MCP handoff URL.
 */

import type { FeatureCollection } from 'geojson';

export const DOPPLER_MAP_SCHEMA = 'doppler.map.v1' as const;

export type MapAccessTier = 'view' | 'edit';

export type MapPlaceRef = {
  provider: 'foursquare' | 'geocode';
  externalId?: string;
};

export type MapStopV1 = {
  id: string;
  order: number;
  label: string;
  lat: number;
  lng: number;
  placeRef?: MapPlaceRef;
  notes?: string;
  matchReason?: string;
};

export type MapPresentationV1 = {
  providerId: string;
  style: string;
  styleUri: string;
  theme: 'light' | 'dark';
  georefRegion?: string;
  overlay?: {
    fill: string;
    stroke: string;
    width: number;
    fillOpacity: number;
    lineWidth: number;
  };
};

export type CorioMapV1 = {
  schema: typeof DOPPLER_MAP_SCHEMA;
  mapId: string;
  title: string;
  summary?: string;
  presentation: MapPresentationV1;
  stops: MapStopV1[];
  route?: FeatureCollection;
  createdAt: string;
  updatedAt: string;
};

export type CorioMapMetaV1 = {
  mapId: string;
  title: string;
  inviteCode: string;
  accessTier: MapAccessTier;
  version: 1;
  stopCount: number;
  updatedAt: string;
  lockerDid: string;
  futureDeepLink?: string;
};

export type MapsCatalogEntryV1 = {
  code: string;
  mapId: string;
  lockerDid: string;
  title: string;
  stopCount: number;
  updatedAt: string;
  accessTier: MapAccessTier;
};

export type MapsCatalogV1 = {
  packageId: 'maps-platform';
  version: 1;
  description: string;
  lockerKeys: {
    catalog: string;
    meta: string;
    payload: string;
    route: string;
  };
  entries: MapsCatalogEntryV1[];
};

export type CorioMapHandoff = {
  mapId: string;
  inviteCode: string;
  lockerDid: string;
  title: string;
  stopCount: number;
  accessTier: MapAccessTier;
  instructions: string;
};
