import type { MultiPolygon, Polygon } from '@doppler-group/geokit/core';

export interface CountyFeature {
  type: 'Feature';
  geometry: Polygon | MultiPolygon;
  properties: {
    fips?: string;
    zip?: string;
    /** Crosswalk / locker builds only — stripped at CDN export. */
    name?: string;
    countyName?: string;
    dmaSlug?: string;
    dmaName?: string;
    [key: string]: unknown;
  };
}
