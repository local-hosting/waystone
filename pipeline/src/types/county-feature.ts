import type { MultiPolygon, Polygon } from '@doppler-group/geokit';

export interface CountyFeature {
  type: 'Feature';
  geometry: Polygon | MultiPolygon;
  properties: {
    fips?: string;
    zip?: string;
    /** Georef / locker builds only — stripped at CDN export. */
    name?: string;
    countyName?: string;
    dmaSlug?: string;
    dmaName?: string;
    [key: string]: unknown;
  };
}
