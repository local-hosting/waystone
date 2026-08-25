import '../../../geokit/packages/ui/src/theme.css';
import { configure } from '../../../geokit/packages/ui/src/providers/registry.ts';
import { registerShapesCdnLayerDatasets } from '../../host/map/index.ts';
import { mountDemoNavFromDocument } from './nav.js';

const ELEMENT_LOADERS = {
  layer: () => import('../../../geokit/packages/ui/src/components/elements/layer/layer.ts'),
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

  await import('../../../geokit/packages/ui/src/index.ts');
  await ELEMENT_LOADERS.layer();

  return { maptilerKey, mapboxToken };
}
