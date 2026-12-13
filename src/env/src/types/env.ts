/** Trimmed string map — process.env, Vite import.meta.env, or injected test env. */
export type WaystoneEnv = Record<string, string | undefined>;

export const MAP_PROVIDER_KEYS = ['WAYSTONE_MAP_PROVIDER', 'MAP_PROVIDER'] as const;

export const MAP_GENERIC_API_KEY_KEYS = ['WAYSTONE_MAP_API_KEY', 'MAP_API_KEY'] as const;

export const MAPTILER_KEY_KEYS = ['MAPTILER_KEY', 'WAYSTONE_MAPTILER_KEY'] as const;

export const MAPBOX_KEY_KEYS = [
  'MAPBOX_TOKEN',
  'MAPBOX_ACCESS_TOKEN',
  'WAYSTONE_MAPBOX_KEY',
] as const;

export const PROTOMAPS_KEY_KEYS = ['PROTOMAPS_KEY', 'WAYSTONE_PROTOMAPS_KEY'] as const;

export const ROUTING_TOKEN_KEYS = ['WAYSTONE_ROUTING_TOKEN', 'ROUTING_TOKEN'] as const;

export const MAP_REFERER_KEYS = [
  'WAYSTONE_MAP_REFERER',
  'MAP_REFERER',
  'MAPTILER_REFERER',
  'WAYSTONE_MAPTILER_REFERER',
] as const;

export const MAP_HOST_URL_KEYS = ['WAYSTONE_MAP_HOST_URL', 'MAP_HOST_URL'] as const;

export const MAP_STYLE_URL_KEYS = ['WAYSTONE_MAP_STYLE_URL', 'MAP_STYLE_URL'] as const;

export const TILE_API_URL_KEYS = ['WAYSTONE_TILE_API_URL', 'TILE_API_URL'] as const;

export const TILE_CDN_URL_KEYS = ['WAYSTONE_TILE_CDN_URL', 'TILE_CDN_URL'] as const;

export const GOOGLE_PLACES_KEY_KEYS = [
  'GOOGLE_PLACES_API_KEY',
  'GOOGLE_MAPS_API_KEY',
  'WAYSTONE_GOOGLE_PLACES_KEY',
] as const;

export const HERE_KEY_KEYS = [
  'HERE_API_KEY',
  'WAYSTONE_HERE_API_KEY',
] as const;

export const STADIA_KEY_KEYS = [
  'STADIA_API_KEY',
  'STADIA_KEY',
  'WAYSTONE_STADIA_KEY',
] as const;

export const TOMTOM_KEY_KEYS = [
  'TOMTOM_API_KEY',
  'TOMTOM_KEY',
  'WAYSTONE_TOMTOM_KEY',
] as const;

export const AZURE_MAPS_KEY_KEYS = [
  'AZURE_MAPS_KEY',
  'AZURE_MAPS_API_KEY',
  'AZURE_SUBSCRIPTION_KEY',
  'WAYSTONE_AZURE_MAPS_KEY',
] as const;

export const ESRI_KEY_KEYS = [
  'ESRI_API_KEY',
  'ARCGIS_API_KEY',
  'WAYSTONE_ESRI_API_KEY',
] as const;

export const OVERTURE_PLACES_URL_KEYS = [
  'OVERTURE_PLACES_URL',
  'WAYSTONE_OVERTURE_PLACES_URL',
] as const;

export const OVERTURE_PLACES_KEY_KEYS = [
  'OVERTURE_PLACES_API_KEY',
  'WAYSTONE_OVERTURE_PLACES_API_KEY',
] as const;

export const FOURSQUARE_KEY_KEYS = [
  'FOURSQUARE_SERVICE_API_KEY',
  'FOURSQUARE_API_KEY',
  'FSQ_API_KEY',
  'WAYSTONE_FOURSQUARE_KEY',
] as const;


export type EnvAliasGroup = {
  sources: readonly string[];
  targets: readonly string[];
};

/** Mirror keys across legacy names so one configured value satisfies all readers. */
export const WAYSTONE_ENV_ALIAS_GROUPS: EnvAliasGroup[] = [
  {
    sources: [...MAP_GENERIC_API_KEY_KEYS, ...MAPTILER_KEY_KEYS],
    targets: ['MAPTILER_KEY', 'WAYSTONE_MAP_API_KEY', 'WAYSTONE_MAPTILER_KEY'],
  },
  {
    sources: [...MAPBOX_KEY_KEYS, ...ROUTING_TOKEN_KEYS],
    targets: ['MAPBOX_TOKEN', 'WAYSTONE_ROUTING_TOKEN', 'ROUTING_TOKEN'],
  },
  {
    sources: [...FOURSQUARE_KEY_KEYS],
    targets: ['FOURSQUARE_SERVICE_API_KEY', 'FOURSQUARE_API_KEY', 'FSQ_API_KEY'],
  },
];
