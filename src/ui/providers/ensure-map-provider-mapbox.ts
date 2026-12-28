/**
 * Register and initialize only the Mapbox UI provider.
 */

import { ensureMapboxGlCss } from '../utils/mapbox-gl-css';
import type { BaseUIProvider } from './types';
import type { MapProviderHost } from './map-provider-host';
import { getProviderByName, registerUIProvider, setUIProvider } from './registry';

export async function ensureMapboxMapProvider(host: MapProviderHost): Promise<BaseUIProvider> {
  const providerName = host.getAttribute('provider') || 'mapbox';
  if (providerName !== 'mapbox') {
    throw new Error(
      `This map build only supports provider="mapbox" (received "${providerName}").`,
    );
  }

  await ensureMapboxGlCss();

  const existingProvider = await getProviderByName('mapbox').catch(() => null);
  const accessToken = host.getAttribute('access-token');
  const styleUrl = host.getAttribute('style-url') || undefined;
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - import.meta is available in ESNext modules
  const token = accessToken || import.meta.env?.MAPBOX_TOKEN;
  const config =
    token || styleUrl
      ? {
          ...(token ? { accessToken: token } : {}),
          ...(styleUrl ? { styleUrl } : {}),
        }
      : undefined;

  if (!existingProvider) {
    const { MapboxUIProvider } = await import('./mapbox-provider');
    registerUIProvider('mapbox', new MapboxUIProvider());
  }

  const provider = await getProviderByName('mapbox', config);
  if (!host.getAttribute('provider')) {
    host.setAttribute('provider', 'mapbox');
  }
  await setUIProvider('mapbox');
  return provider;
}
