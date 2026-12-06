import { createKeyedPluginRegistrar, type WaystoneServicePlugin } from '@local-hosting/waystone/service/plugin';
import { resolveGooglePlacesApiKey } from '@local-hosting/waystone/env/service-keys';
import { GooglePlacesService } from './google-places-service';

export const googlePlacesPlugin: WaystoneServicePlugin = {
  name: 'google-places',
  capabilities: ['placeSearch'],
  createService: () => new GooglePlacesService(),
  chain: { placeSearch: 'append' },
};

export const registerGooglePlacesPlugin = createKeyedPluginRegistrar(
  googlePlacesPlugin,
  (overrides) => {
    const apiKey = overrides?.googlePlacesApiKey ?? resolveGooglePlacesApiKey();
    return apiKey ? { apiKey } : null;
  }
);

export { GooglePlacesService } from './google-places-service';
