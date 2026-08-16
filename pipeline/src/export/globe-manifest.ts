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
} from '../../../host/types/globe-cdn.js';

/** @deprecated Use GlobeCdnManifestV2 */
export type GlobeCdnManifestV1 = import('../../../host/types/globe-cdn.js').GlobeCdnManifestV2;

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
} from '../../../host/paths-node.js';

import { globeMarketRelPath, NIELSEN_DMA_PROVIDER } from '../../../host/paths-node.js';

/** @deprecated Use globeMarketRelPath */
export function globeCdnAssetRelPath(_layer: string, slug: string): string {
  return globeMarketRelPath(NIELSEN_DMA_PROVIDER, slug);
}
