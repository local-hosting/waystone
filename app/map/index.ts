import { registerLayerDatasetMount } from '@doppler-group/geokit/ui/geojson-loader';
import { mountCountyDataset } from './datasets/county.js';
import { mountDmaDataset } from './datasets/dma.js';
import { mountCityDataset } from './datasets/city.js';
import { mountStateDataset } from './datasets/state.js';
import { mountZipDataset } from './datasets/zip.js';

let registered = false;

/** Register geo dataset mounts for gk-layer (county, state, dma, city, zip). */
export function registerShapesCdnLayerDatasets(): void {
  if (registered) return;
  registered = true;

  registerLayerDatasetMount('county', mountCountyDataset);
  registerLayerDatasetMount('dma', mountDmaDataset);
  registerLayerDatasetMount('city', mountCityDataset);
  registerLayerDatasetMount('state', mountStateDataset);
  registerLayerDatasetMount('zip', mountZipDataset);
}

export {
  configureShapesCdnMap,
  getShapesCdnMapPaintConfig,
  resetShapesCdnMapPaintConfig,
  type BoundaryColorMode,
  type BoundaryFillPaint,
  type DmaColorOptions,
  type DmaMarketColorInput,
  type ShapesCdnMapPaintConfig,
} from './config.js';

export { mountCountyDataset, COUNTY_DATASET_IDS } from './datasets/county.js';
export { mountDmaDataset } from './datasets/dma.js';
export { mountCityDataset, CITY_DATASET_IDS } from './datasets/city.js';
export { mountStateDataset, STATE_DATASET_IDS } from './datasets/state.js';
export { mountZipDataset } from './datasets/zip.js';

export { createShapesCdnCellLayerLoader, type CreateShapesCdnCellLayerLoaderOptions } from './loaders/cell-layer.js';

export {
  addCountyBoundaries,
  addStateBoundaries,
  addBoundaryOutlineForPreset,
  boundaryOutlinePreset,
  boundaryOutlinePresetConfig,
  applyCityLinePaint,
  applyStateLinePaint,
  ensureCityBoundaries,
  refreshBoundaryOutlineForPreset,
  refreshCityBoundaries,
  refreshCountyBoundaries,
  refreshStateBoundaries,
  removeCityBoundaries,
  removeCountyBoundaries,
  removeStateBoundaries,
  setCityLineOpacity,
  type BoundaryOutlineBoundaryConfig,
  type BoundaryOutlineLayerConfig,
  type BoundaryOutlinePresetKind,
  type CityBoundaryConfig,
  type CountyBoundaryConfig,
  type StateBoundaryConfig,
} from './boundary-outline-preset.js';
