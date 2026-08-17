/**
 * Globe manifest — re-exports types and path helpers.
 */
import type { GlobeManifestV2 } from '../../../host/types/globe.js';

export type {
  GlobeAssetEntry,
  GlobeCatalogIndex,
  GlobeIndex,
  GlobeManifestV2,
  GlobeMarketMeta,
  GlobeNavNode,
  GlobeProvider,
  GlobeStateDetailIndex,
  GlobeStatesIndex,
} from '../../../host/types/globe.js';

/** @deprecated Use GlobeManifestV2 */
export type GlobeCdnManifestV2 = GlobeManifestV2;
/** @deprecated Use GlobeManifestV2 */
export type GlobeCdnManifestV1 = GlobeManifestV2;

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
