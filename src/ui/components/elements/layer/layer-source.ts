export type LayerSourceInput = {
  data?: GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry;
  cluster?: boolean;
  clusterRadius?: number;
  promoteId?: string;
  tiles?: string[];
  tileSize?: number;
};

export function layerSourceSpec(input: LayerSourceInput): Record<string, unknown> | null {
  if (input.tiles?.length) {
    return {
      type: 'raster',
      tiles: input.tiles,
      tileSize: input.tileSize ?? 256,
    };
  }
  if (!input.data) return null;
  return {
    type: 'geojson',
    data: input.data,
    promoteId: input.promoteId ?? 'id',
    ...(input.cluster ? { cluster: true, clusterRadius: input.clusterRadius ?? 50 } : {}),
  };
}
