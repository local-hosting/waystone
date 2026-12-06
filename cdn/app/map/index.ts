import { registerLayerDatasetMount } from '@local-hosting/waystone/ui/geojson-loader';
import { mountCountyDataset } from '../layers/county-dataset.js';
import { mountDmaDataset } from '../layers/dma-dataset.js';
import { mountCityDataset } from '../layers/city-dataset.js';
import { mountStateDataset } from '../layers/state-dataset.js';
import { mountZipDataset } from '../layers/zip-dataset.js';

let registered = false;

/** Register geo dataset mounts for ws-layer (county, state, dma, city, zip). */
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

export { mountCountyDataset, COUNTY_DATASET_IDS } from '../layers/county-dataset.js';
export { mountDmaDataset } from '../layers/dma-dataset.js';
export { mountCityDataset, CITY_DATASET_IDS } from '../layers/city-dataset.js';
export { mountStateDataset, STATE_DATASET_IDS } from '../layers/state-dataset.js';
export { mountZipDataset } from '../layers/zip-dataset.js';

export { createShapesCdnCellLayerLoader, type CreateShapesCdnCellLayerLoaderOptions } from '../layers/cell-layer-loader.js';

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
