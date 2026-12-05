/** @deprecated Import from `./waystone-shapes-env.js` */
export {
  readRuntimeEnv,
  firstEnv,
  stripTrailingSlash,
  resolveGeoCdnBaseUrlFromEnv,
  isGeoCdnConfiguredFromEnv,
  resolveGlobeJwtFromEnv as resolveShapesCdnJwtFromEnv,
  resolveGlobeJwtSecretFromEnv as resolveShapesCdnJwtSecretFromEnv,
  resolveCdnTokenSubFromEnv,
  formatGlobeAuthHeader as formatShapesCdnAuthHeader,
  globeAuthHeaderFromEnv as shapesCdnAuthHeaderFromEnv,
  isGlobeJwtConfigured as isShapesCdnJwtConfigured,
  GEO_CDN_URL_KEYS,
  GEO_CDN_JWT_KEYS,
  GEO_CDN_JWT_SECRET_KEYS,
  type GlobeRuntimeEnv,
} from './waystone-shapes-env.js';
