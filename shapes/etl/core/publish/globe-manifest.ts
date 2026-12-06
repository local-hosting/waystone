/**
 * Globe manifest — re-exports types and path helpers.
 */
import type { GlobeManifestV2 } from '../../../app/types/globe.js';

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
} from '../../../app/types/globe.js';

/** @deprecated Use GlobeManifestV2 */
export type ShapesCdnManifestV2 = GlobeManifestV2;
/** @deprecated Use GlobeManifestV2 */
export type ShapesCdnManifestV1 = GlobeManifestV2;

export {
  WAYSTONE_SHAPES_NAMESPACE,
  readGlobeMarketMeta,
  globeLayerIndexUrl,
  globeLayerRelPath,
  globeLayerUrl,
} from './globe-namespace.js';

export {
  CDN_NAMESPACE,
  WAYSTONE_SHAPES_ROOT,
  GLOBE_DEFAULT_COUNTRY,
  NIELSEN_DMA_PROVIDER,
  globeCountiesBulkUrl,
  globeStateLayerIndexUrl,
  globeCountryUrl,
  globeMarketUrl,
} from '../../../app/paths-node.js';

import { globeMarketRelPath, NIELSEN_DMA_PROVIDER } from '../../../app/paths-node.js';

/** @deprecated Use globeMarketRelPath */
export function shapesCdnAssetRelPath(_layer: string, slug: string): string {
  return globeMarketRelPath(NIELSEN_DMA_PROVIDER, slug);
}
