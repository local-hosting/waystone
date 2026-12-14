import { createKeyedPluginRegistrar, type WaystoneServicePlugin } from '@local-hosting/waystone/service/plugin';
import {
  resolveOverturePlacesApiKey,
  resolveOverturePlacesUrl,
} from '@local-hosting/waystone/env/service-keys';
import { OverturePlacesService } from './overture-places-service';

export const overturePlacesPlugin: WaystoneServicePlugin = {
  name: 'overture-places',
  capabilities: ['placeSearch'],
  createService: () => new OverturePlacesService(),
  chain: { placeSearch: 'append' },
};

export const registerOverturePlacesPlugin = createKeyedPluginRegistrar(
  overturePlacesPlugin,
  (overrides) => {
    const placesUrl = overrides?.overturePlacesUrl ?? resolveOverturePlacesUrl();
    if (!placesUrl) {
      return null;
    }
    const apiKey = overrides?.overturePlacesApiKey ?? resolveOverturePlacesApiKey();
    return apiKey ? { placesUrl, apiKey } : { placesUrl };
  }
);

export {
  OverturePlacesService,
  buildOverturePlacesUrl,
  formatOvertureAddress,
  normalizeOverturePlace,
  overturePlacesHeaders,
} from './overture-places-service';
export type {
  OvertureProviderConfig,
  OverturePlaceFeature,
  OverturePlacesResponse,
} from './types/overture-places';
