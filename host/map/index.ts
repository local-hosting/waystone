import { registerLayerDatasetMount } from '@doppler-group/geokit/geojson-loader';
import { mountCountyDataset } from './datasets/county.js';
import { mountDmaDataset } from './datasets/dma.js';
import { mountPlaceDataset } from './datasets/place.js';
import { mountStateDataset } from './datasets/state.js';
import { mountZipDataset } from './datasets/zip.js';

let registered = false;

/** Register Globe CDN dataset mounts for gk-layer (county, state, dma, place, zip). */
export function registerGlobeCdnLayerDatasets(): void {
  if (registered) return;
  registered = true;

  registerLayerDatasetMount('county', mountCountyDataset);
  registerLayerDatasetMount('dma', mountDmaDataset);
  registerLayerDatasetMount('place', mountPlaceDataset);
  registerLayerDatasetMount('state', mountStateDataset);
  registerLayerDatasetMount('zip', mountZipDataset);
}

export {
  configureGlobeCdnMap,
  getGlobeCdnMapPaintConfig,
  resetGlobeCdnMapPaintConfig,
  type AdminColorMode,
  type AdminFillPaint,
  type DmaColorOptions,
  type DmaMarketColorInput,
  type GlobeCdnMapPaintConfig,
} from './config.js';

export { mountCountyDataset } from './datasets/county.js';
export { mountDmaDataset } from './datasets/dma.js';
export { mountPlaceDataset } from './datasets/place.js';
export { mountStateDataset } from './datasets/state.js';
export { mountZipDataset } from './datasets/zip.js';

export { createGlobeCdnCellLayerLoader, type CreateGlobeCdnCellLayerLoaderOptions } from './loaders/cell-layer.js';

export {
  addCountyBoundaries,
  addStateBoundaries,
  addAdminOutlineForPreset,
  adminOutlinePreset,
  adminOutlinePresetConfig,
  applyCountyLinePaint,
  applyPlaceLinePaint,
  applyStateLinePaint,
  ensurePlaceBoundaries,
  refreshAdminOutlineForPreset,
  refreshCountyBoundaries,
  refreshPlaceBoundaries,
  refreshStateBoundaries,
  removeCountyBoundaries,
  removePlaceBoundaries,
  removeStateBoundaries,
  setPlaceLineOpacity,
  type AdminOutlineBoundaryConfig,
  type AdminOutlineLayerConfig,
  type AdminOutlinePresetKind,
  type CountyBoundaryConfig,
  type PlaceBoundaryConfig,
  type StateBoundaryConfig,
} from './admin-outline-preset.js';
