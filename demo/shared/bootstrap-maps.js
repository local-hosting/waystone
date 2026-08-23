import '../../../geokit/packages/core/src/ui/theme.css';
import { configure } from '../../../geokit/packages/core/src/ui/providers/registry.ts';
import { registerShapesCdnLayerDatasets } from '../../host/map/index.ts';
import { mountDemoNavFromDocument } from './nav.js';

const ELEMENT_LOADERS = {
  layer: () => import('../../../geokit/packages/core/src/ui/components/elements/layer/layer.ts'),
};

/** @param {{ mountNav?: boolean }} [options] */
export async function setupMapsDemo(options = {}) {
  const { mountNav = true } = options;

  if (mountNav) mountDemoNavFromDocument();

  const maptilerKey = import.meta.env.MAPTILER_KEY;
  const mapboxToken = import.meta.env.MAPBOX_TOKEN;

  registerShapesCdnLayerDatasets();

  configure({
    maptiler: { apiKey: maptilerKey },
    mapbox: { accessToken: mapboxToken },
  });

  await import('../../../geokit/packages/core/src/ui/core.ts');
  await ELEMENT_LOADERS.layer();

  return { maptilerKey, mapboxToken };
}
