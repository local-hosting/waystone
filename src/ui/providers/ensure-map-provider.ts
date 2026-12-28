/**
 * Load CSS and register only the UI provider selected on the map element.
 */

import { debug } from '../utils/logger';
import { ensureMapboxGlCss } from '../utils/mapbox-gl-css';
import { ensureMaplibreGlCss } from '../utils/maplibre-gl-css';
import { isMaplibreLayoutCssLoaded } from '../components/elements/map/style/map-controls-styles';
import { ensureMaptilerUIProviderRegistered } from './lazy-ui-provider';
import {
  isMaplibreStyleProvider,
  type MapProviderHost,
} from './map-provider-host';
import type { BaseUIProvider } from './types';
import { getProviderByName, registerUIProvider, setUIProvider } from './registry';

async function ensureProviderCss(providerName: string): Promise<void> {
  if (providerName === 'maptiler') {
    if (!isMaplibreLayoutCssLoaded()) {
      await import('@maptiler/sdk/dist/maptiler-sdk.css');
    }
    return;
  }
  if (providerName === 'mapbox') {
    await ensureMapboxGlCss();
    return;
  }
  if (providerName === 'protomaps' || isMaplibreStyleProvider(providerName)) {
    if (!isMaplibreLayoutCssLoaded()) {
      await ensureMaplibreGlCss();
    }
  }
}

async function registerMissingProvider(providerName: string): Promise<void> {
  if (providerName === 'maptiler') {
    await ensureMaptilerUIProviderRegistered();
    return;
  }
  if (providerName === 'mapbox') {
    const { MapboxUIProvider } = await import('./mapbox-provider');
    registerUIProvider('mapbox', new MapboxUIProvider());
    return;
  }
  if (providerName === 'protomaps') {
    const { ProtomapsUIProvider } = await import('./protomaps-provider');
    registerUIProvider('protomaps', new ProtomapsUIProvider());
    return;
  }
  if (isMaplibreStyleProvider(providerName)) {
    const { MapLibreStyleUIProvider } = await import('./maplibre-style-provider');
    registerUIProvider(providerName, new MapLibreStyleUIProvider(providerName));
    return;
  }
  throw new Error(
    `Unknown provider: ${providerName}. Supported: maptiler, mapbox, protomaps, openfreemap, carto, stadia, esri, here, tomtom, azure, osm, overture`,
  );
}

function configFromHost(
  host: MapProviderHost,
  providerName: string,
):
  | { accessToken?: string; styleUrl?: string }
  | { apiKey?: string; styleUrl?: string; pmtilesUrl?: string; labelLanguage?: string }
  | undefined {
  const apiKey = host.getAttribute('api-key');
  if (providerName === 'mapbox') {
    const accessToken = host.getAttribute('access-token');
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore - import.meta is available in ESNext modules
    const token = accessToken || import.meta.env?.MAPBOX_TOKEN;
    const styleUrl = host.getAttribute('style-url') || undefined;
    if (token || styleUrl) {
      return {
        ...(token ? { accessToken: token } : {}),
        ...(styleUrl ? { styleUrl } : {}),
      };
    }
    return undefined;
  }
  if (providerName === 'protomaps') {
    return host.protomapsConfigFromAttributes();
  }
  if (isMaplibreStyleProvider(providerName)) {
    const styleUrl = host.getAttribute('style-url') || undefined;
    if (apiKey || styleUrl) {
      return {
        ...(apiKey ? { apiKey } : {}),
        ...(styleUrl ? { styleUrl } : {}),
      };
    }
    return undefined;
  }
  if (providerName === 'maptiler' && apiKey) {
    return { apiKey };
  }
  return undefined;
}

export async function ensureSelectedMapProvider(host: MapProviderHost): Promise<BaseUIProvider> {
  const providerName = host.getAttribute('provider');
  const apiKey = host.getAttribute('api-key');

  if (providerName) {
    await ensureProviderCss(providerName);
    const existingProvider = await getProviderByName(providerName).catch(() => null);
    if (!existingProvider) {
      await registerMissingProvider(providerName);
    }
    const provider = await getProviderByName(providerName, configFromHost(host, providerName));
    await setUIProvider(providerName);
    return provider;
  }

  try {
    return host.getUIProvider();
  } catch {
    if (!apiKey) {
      throw new Error(
        'No UI provider set. Add provider="maptiler", provider="mapbox", or provider="protomaps", or provide api-key for auto MapTiler initialization',
      );
    }
    debug.warn('Auto-initializing MapTiler provider from api-key attribute');
    await ensureMaptilerUIProviderRegistered();
    const provider = await getProviderByName('maptiler', { apiKey });
    if (!host.getAttribute('provider')) {
      host.setAttribute('provider', 'maptiler');
    }
    await setUIProvider('maptiler');
    return provider;
  }
}
