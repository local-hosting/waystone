export type { WaystoneEnv, EnvAliasGroup } from './types/env';
export type { MapStaticProviderId, MapUiProviderId } from './types/map-provider';
export {
  FOURSQUARE_KEY_KEYS,
  GOOGLE_PLACES_KEY_KEYS,
  WAYSTONE_ENV_ALIAS_GROUPS,
  MAPBOX_KEY_KEYS,
  PROTOMAPS_KEY_KEYS,
  MAP_GENERIC_API_KEY_KEYS,
  MAP_HOST_URL_KEYS,
  MAP_PROVIDER_KEYS,
  MAP_REFERER_KEYS,
  MAP_STYLE_URL_KEYS,
  MAPTILER_KEY_KEYS,
  ESRI_KEY_KEYS,
  HERE_KEY_KEYS,
  OVERTURE_PLACES_KEY_KEYS,
  OVERTURE_PLACES_URL_KEYS,
  STADIA_KEY_KEYS,
  TOMTOM_KEY_KEYS,
  AZURE_MAPS_KEY_KEYS,
  ROUTING_TOKEN_KEYS,
  TILE_API_URL_KEYS,
  TILE_CDN_URL_KEYS,
} from './types/env';

export {
  envTrim,
  firstEnv,
  readProcessEnv,
  readRuntimeEnv,
  readViteEnv,
  stripTrailingSlash,
  writeEnvKeys,
} from './primitives';

export { applyWaystoneEnvAliases } from './aliases';

export {
  resolveDedicatedMapKeysFromEnv,
  resolveMapApiKeyFromEnv,
  resolveMapboxKeyFromEnv,
  resolveStadiaKeyFromEnv,
  resolveHereKeyFromEnv,
  resolveEsriKeyFromEnv,
  resolveTomTomKeyFromEnv,
  resolveAzureMapsKeyFromEnv,
  resolveProtomapsKeyFromEnv,
  resolveMapProviderIdFromEnv,
  resolveMapRefererFromEnv,
  resolveMaptilerKeyFromEnv,
  type MapProviderEnv,
} from './map-credentials';

export {
  DEFAULT_MAP_HOST_URL,
  resolveFoursquareApiKey,
  resolveGooglePlacesApiKey,
  resolveGeocodingApiKey,
  resolveMapHostBaseUrlFromEnv,
  resolveRoutingAccessToken,
  resolveHereApiKey,
  resolveEsriApiKey,
  resolveOverturePlacesUrl,
  resolveOverturePlacesApiKey,
} from './service-keys';

