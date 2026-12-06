import { createKeyedPluginRegistrar, type WaystoneServicePlugin } from '@local-hosting/waystone/service/plugin';
import { resolveEsriApiKey } from '@local-hosting/waystone/env/service-keys';
import { EsriPlacesService } from './esri-places-service';

export const esriPlacesPlugin: WaystoneServicePlugin = {
  name: 'esri-places',
  capabilities: ['placeSearch'],
  createService: () => new EsriPlacesService(),
  chain: { placeSearch: 'append' },
};

export const registerEsriPlacesPlugin = createKeyedPluginRegistrar(
  esriPlacesPlugin,
  (overrides) => {
    const apiKey = overrides?.esriApiKey ?? resolveEsriApiKey();
    return apiKey ? { apiKey } : null;
  }
);

export {
  EsriPlacesService,
  buildEsriNearPointUrl,
  normalizeEsriPlace,
  isEsriCategoryId,
  esriPlacesHeaders,
} from './esri-places-service';
