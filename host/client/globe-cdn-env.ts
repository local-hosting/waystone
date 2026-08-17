/** @deprecated Import from `./globe-env.js` */
export {
  readRuntimeEnv,
  firstEnv,
  stripTrailingSlash,
  resolveGeoCdnBaseUrlFromEnv,
  isGeoCdnConfiguredFromEnv,
  resolveGlobeJwtFromEnv as resolveGlobeCdnJwtFromEnv,
  resolveGlobeJwtSecretFromEnv as resolveGlobeCdnJwtSecretFromEnv,
  resolveCdnTokenSubFromEnv,
  formatGlobeAuthHeader as formatGlobeCdnAuthHeader,
  globeAuthHeaderFromEnv as globeCdnAuthHeaderFromEnv,
  isGlobeJwtConfigured as isGlobeCdnJwtConfigured,
  GEO_CDN_URL_KEYS,
  GEO_CDN_JWT_KEYS,
  GEO_CDN_JWT_SECRET_KEYS,
  type GlobeRuntimeEnv,
} from './globe-env.js';
