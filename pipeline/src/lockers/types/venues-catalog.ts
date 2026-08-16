/** Venues / brands platform catalog (places-data → venues-catalog locker). */

export interface VenuesCatalogV1 {
  packageId: 'venues-conus';
  version: 1;
  description: string;
  lockerKeys: {
    catalog: string;
    brands: string;
    colors: string;
    labels: string;
    services: string;
    ratings: string;
    geopoints: string;
  };
  brandCount: number;
}

export type PlatformBrandsIndex = Record<string, string[]>;
export type PlatformBrandColors = Record<string, string>;
export type PlatformBrandLabels = Record<string, string>;
