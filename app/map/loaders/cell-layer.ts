import type { GeoJsonLoader, GeoJsonLoadRequest } from '@doppler-group/geokit/ui/geojson-loader';
import { featuresMapToCollection } from '@doppler-group/geokit/ui/geojson-loader';
import {
  createCellLayerLoader,
  type CellLayerId,
} from '../../client/cell-layers.js';
import type { ShapesCdnFetchOptions } from '../../client/fetch-options.js';

export type CreateShapesCdnCellLayerLoaderOptions = ShapesCdnFetchOptions & {
  layer: CellLayerId;
  getRequestInit?: () => RequestInit;
  getFeatureId: (feature: GeoJSON.Feature) => string | null;
};

/** GeoJsonLoader backed by Globe CDN H3 cell bundles (`/h3/{id}.json`). */
export function createShapesCdnCellLayerLoader(
  options: CreateShapesCdnCellLayerLoaderOptions
): GeoJsonLoader {
  const cellLoader = createCellLayerLoader({
    baseUrl: options.baseUrl,
    getRequestInit: options.getRequestInit,
    init: options.init,
  });

  return async (request: GeoJsonLoadRequest) => {
    if (request.scope !== 'viewport') return null;

    const features = new Map<string, GeoJSON.Feature>();
    const zoom = request.viewport.zoom;
    const resolution = cellLoader.cellLayerResolutionForZoom(zoom, options.layer);
    if (resolution == null) return null;

    await cellLoader.loadLayerForViewport({
      viewport: {
        bounds: request.viewport.bounds,
        centerLat: request.viewport.centerLat,
        centerLng: request.viewport.centerLng,
        zoom,
      },
      layer: options.layer,
      target: features,
      replace: true,
      loadedCellIds: new Set<string>(),
      getFeatureId: options.getFeatureId,
    });

    return features.size ? { collection: featuresMapToCollection(features) } : null;
  };
}

