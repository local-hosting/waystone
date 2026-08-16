import '../../../../packages/geokit/src/ui/theme.css';
import { configure } from '../../../../packages/geokit/src/ui/providers/registry.ts';
import { registerGlobeCdnLayerDatasets } from '../../host/geokit/index.ts';
import { mountDemoNavFromDocument } from './nav.js';

const ELEMENT_LOADERS = {
  layer: () => import('../../../../packages/geokit/src/ui/components/elements/layer/layer.ts'),
};

/** @param {{ mountNav?: boolean }} [options] */
export async function setupMapsDemo(options = {}) {
  const { mountNav = true } = options;

  if (mountNav) mountDemoNavFromDocument();

  const maptilerKey = import.meta.env.MAPTILER_KEY;
  const mapboxToken = import.meta.env.MAPBOX_TOKEN;

  registerGlobeCdnLayerDatasets();

  configure({
    maptiler: { apiKey: maptilerKey },
    mapbox: { accessToken: mapboxToken },
  });

  await import('../../../../packages/geokit/src/ui/core.ts');
  await ELEMENT_LOADERS.layer();

  return { maptilerKey, mapboxToken };
}
