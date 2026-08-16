export type ViewportBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

export type CellLayerViewport = {
  bounds: ViewportBounds;
  centerLat: number;
  centerLng: number;
  zoom: number;
};
