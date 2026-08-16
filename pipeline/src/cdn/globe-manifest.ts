/**
 * Globe CDN manifest — re-exports types and path helpers.
 */

export type {
  GlobeCdnAssetEntry,
  GlobeCdnCatalogIndex,
  GlobeCdnIndex,
  GlobeCdnManifestV2,
  GlobeCdnMarketMeta,
  GlobeCdnNavNode,
  GlobeCdnProvider,
  GlobeCdnStateDetailIndex,
  GlobeCdnStatesIndex,
} from '@corio-platforms/globe-static/types';

/** @deprecated Use GlobeCdnManifestV2 */
export type GlobeCdnManifestV1 = import('@corio-platforms/globe-static/types').GlobeCdnManifestV2;

export {
  GLOBE_CDN_NAMESPACE,
  readGlobeMarketMeta,
  globeLayerIndexUrl,
  globeLayerRelPath,
  globeLayerUrl,
} from './globe-namespace.js';

export {
  CDN_NAMESPACE,
  GLOBE_CDN_ROOT,
  GLOBE_DEFAULT_COUNTRY,
  NIELSEN_DMA_PROVIDER,
  globeAdminCountiesAllUrl,
  globeAdminStatesIndexUrl,
  globeCountryUrl,
  globeMarketUrl,
} from '@corio-platforms/globe-static/paths/node';

import { globeMarketRelPath, NIELSEN_DMA_PROVIDER } from '@corio-platforms/globe-static/paths/node';

/** @deprecated Use globeMarketRelPath */
export function globeCdnAssetRelPath(_layer: string, slug: string): string {
  return globeMarketRelPath(NIELSEN_DMA_PROVIDER, slug);
}
