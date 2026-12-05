/**
 * Globe CDN country taxonomy — admin-1 layout and browse metadata per country.
 */

export type GlobeCountry = 'us' | 'ca' | 'gb' | 'jp';

export type Admin1LayerSegment = 'state' | 'province' | 'territory' | 'nation' | 'prefecture';

export type CountryBrowseLayer = {
  id: string;
  label: string;
  segment: Admin1LayerSegment | 'county' | 'city' | 'zip';
  description: string;
};

export type CountryTaxonomyEntry = {
  code: GlobeCountry;
  label: string;
  countryOutlineName: string;
  browseDescription: string;
  browseLayers: readonly CountryBrowseLayer[];
  admin1ShardSegment: (admin1Code: string) => Admin1LayerSegment;
  admin1BulkIndexFile: 'states.json';
};

export const GLOBE_COUNTRIES = ['us', 'ca', 'gb', 'jp'] as const satisfies readonly GlobeCountry[];

export const GLOBE_COUNTRY_CODES_PATTERN = GLOBE_COUNTRIES.join('|');

export const ADMIN1_LAYER_SEGMENTS_PATTERN = 'state|province|territory|nation|prefecture';

/** Territories vs provinces — mirrors Statistics Canada PRUID bands. */
export function canadaDivisionKind(code: string): 'province' | 'territory' {
  const normalized = code.trim().toLowerCase();
  return new Set(['nt', 'nu', 'yt']).has(normalized) ? 'territory' : 'province';
}

const US_TAXONOMY: CountryTaxonomyEntry = {
  code: 'us',
  label: 'United States',
  countryOutlineName: 'United States',
  browseDescription: 'County, state, ZIP, cities, and census place shapes',
  browseLayers: [
    { id: 'county', label: 'Counties', segment: 'county', description: 'County shapes at /country/us/county/{fips}' },
    { id: 'state', label: 'States', segment: 'state', description: 'State boundaries at /country/us/state/{code}' },
    { id: 'city', label: 'Cities', segment: 'city', description: 'Cities by state at /country/us/state/{state}/city/{slug}' },
    { id: 'zip', label: 'ZIP Codes', segment: 'zip', description: 'ZIP code shapes at /country/us/zip/{zip}' },
  ],
  admin1ShardSegment: () => 'state',
  admin1BulkIndexFile: 'states.json',
};

const CA_TAXONOMY: CountryTaxonomyEntry = {
  code: 'ca',
  label: 'Canada',
  countryOutlineName: 'Canada',
  browseDescription: 'Provinces, territories, and cities',
  browseLayers: [
    { id: 'province', label: 'Provinces', segment: 'province', description: 'Province list at /country/ca/province/{code}' },
    { id: 'territory', label: 'Territories', segment: 'territory', description: 'Territory list at /country/ca/territory/{code}' },
    { id: 'city', label: 'Cities', segment: 'city', description: 'City boundaries at /country/ca/province/{code}/city/{slug}' },
  ],
  admin1ShardSegment: (admin1Code) => canadaDivisionKind(admin1Code),
  admin1BulkIndexFile: 'states.json',
};

const GB_TAXONOMY: CountryTaxonomyEntry = {
  code: 'gb',
  label: 'United Kingdom',
  countryOutlineName: 'United Kingdom',
  browseDescription: 'Constituent nation boundaries',
  browseLayers: [
    {
      id: 'nation',
      label: 'Nations',
      segment: 'nation',
      description: 'England, Scotland, Wales, and Northern Ireland at /country/gb/nation/{code}',
    },
  ],
  admin1ShardSegment: () => 'nation',
  admin1BulkIndexFile: 'states.json',
};

const JP_TAXONOMY: CountryTaxonomyEntry = {
  code: 'jp',
  label: 'Japan',
  countryOutlineName: 'Japan',
  browseDescription: 'Prefecture boundaries',
  browseLayers: [
    {
      id: 'prefecture',
      label: 'Prefectures',
      segment: 'prefecture',
      description: 'Prefecture shapes at /country/jp/prefecture/{code}',
    },
  ],
  admin1ShardSegment: () => 'prefecture',
  admin1BulkIndexFile: 'states.json',
};

export const COUNTRY_TAXONOMY: Record<GlobeCountry, CountryTaxonomyEntry> = {
  us: US_TAXONOMY,
  ca: CA_TAXONOMY,
  gb: GB_TAXONOMY,
  jp: JP_TAXONOMY,
};

export function countryTaxonomy(country: GlobeCountry): CountryTaxonomyEntry {
  return COUNTRY_TAXONOMY[country];
}

export function countryOutlineName(country: GlobeCountry): string {
  return COUNTRY_TAXONOMY[country].countryOutlineName;
}

export function admin1ShardSegment(country: GlobeCountry, admin1Code: string): Admin1LayerSegment {
  return COUNTRY_TAXONOMY[country].admin1ShardSegment(admin1Code);
}

export function admin1ShardSegmentsForCountry(country: GlobeCountry): Admin1LayerSegment[] {
  const segments = new Set<Admin1LayerSegment>();
  for (const layer of COUNTRY_TAXONOMY[country].browseLayers) {
    if (layer.segment === 'county' || layer.segment === 'city' || layer.segment === 'zip') continue;
    segments.add(layer.segment);
  }
  return [...segments];
}

export function isGlobeCountry(value: string): value is GlobeCountry {
  return (GLOBE_COUNTRIES as readonly string[]).includes(value);
}
