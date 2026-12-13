import '../../src/ui/theme.css';
import { configure } from '../../src/ui/providers/registry.ts';
import { createMapTilerDevTransformRequest } from '../../src/ui/config/maptiler-dev-proxy.ts';

const ELEMENT_LOADERS = {
  point: () => import('../../src/ui/components/elements/point/point'),
  popup: () => import('../../src/ui/components/elements/popup/popup'),
  isochrone: () => import('../../src/ui/components/elements/isochrone/isochrone'),
  polygon: () => import('../../src/ui/components/elements/polygon.ts'),
  layer: () => import('../../src/ui/components/elements/layer/layer.ts'),
  h3: () => import('../../src/ui/components/elements/h3.ts'),
  'navigation-control': () => import('../../src/ui/components/controls/navigation-control.ts'),
  marker: () => import('../../src/ui/components/elements/marker.ts'),
};

export const PROVIDER_CREDENTIAL_INPUTS = [
  { provider: 'maptiler', envName: 'MAPTILER_KEY', value: '' },
  { provider: 'mapbox', envName: 'MAPBOX_TOKEN', value: '' },
  { provider: 'protomaps', envName: 'PROTOMAPS_KEY or PROTOMAPS_PMTILES_URL', value: '' },
  { provider: 'stadia', envName: 'STADIA_API_KEY', value: '' },
  { provider: 'here', envName: 'HERE_API_KEY', value: '' },
  { provider: 'tomtom', envName: 'TOMTOM_API_KEY', value: '' },
  { provider: 'azure', envName: 'AZURE_MAPS_KEY', value: '' },
];

/** @param {{ elements?: string[], useFullUi?: boolean }} [options] */
export async function setupMapsDemo(options = {}) {
  const { elements = [], useFullUi = false } = options;

  let maptilerKey = '';
  let mapboxToken = '';
  let stadiaKey = '';
  let hereKey = '';
  let tomtomKey = '';
  let azureKey = '';
  let esriKey = '';
  let protomapsKey = '';
  let protomapsPmtilesUrl = '';
  try {
    const response = import.meta.env.DEV
      ? await fetch(new URL('__waystone-env', new URL(import.meta.env.BASE_URL, window.location.origin)))
      : null;
    if (response?.ok) {
      const runtimeEnv = await response.json();
      maptilerKey = typeof runtimeEnv.maptilerKey === 'string' ? runtimeEnv.maptilerKey : '';
      mapboxToken = typeof runtimeEnv.mapboxToken === 'string' ? runtimeEnv.mapboxToken : '';
      stadiaKey = typeof runtimeEnv.stadiaKey === 'string' ? runtimeEnv.stadiaKey : '';
      hereKey = typeof runtimeEnv.hereKey === 'string' ? runtimeEnv.hereKey : '';
      tomtomKey = typeof runtimeEnv.tomtomKey === 'string' ? runtimeEnv.tomtomKey : '';
      azureKey = typeof runtimeEnv.azureKey === 'string' ? runtimeEnv.azureKey : '';
      esriKey = typeof runtimeEnv.esriKey === 'string' ? runtimeEnv.esriKey : '';
      protomapsKey = typeof runtimeEnv.protomapsKey === 'string' ? runtimeEnv.protomapsKey : '';
      protomapsPmtilesUrl =
        typeof runtimeEnv.protomapsPmtilesUrl === 'string'
          ? runtimeEnv.protomapsPmtilesUrl
          : '';
    }
  } catch {
    // Fall back to build-time Vite values below.
  }

  maptilerKey ||= import.meta.env.MAPTILER_KEY || '';
  mapboxToken ||= import.meta.env.MAPBOX_TOKEN || '';

  const credentialValues = {
    maptiler: maptilerKey,
    mapbox: mapboxToken,
    protomaps: protomapsKey || protomapsPmtilesUrl,
    stadia: stadiaKey,
    here: hereKey,
    tomtom: tomtomKey,
    azure: azureKey,
  };
  for (const input of PROVIDER_CREDENTIAL_INPUTS) {
    input.value = credentialValues[input.provider] ?? '';
  }

  configure({
    maptiler: {
      apiKey: maptilerKey,
      transformRequest: createMapTilerDevTransformRequest({ enabled: import.meta.env.DEV }),
      styleUrls: {
        light: 'dataviz',
        dark: 'dataviz-dark',
      },
    },
    mapbox: {
      accessToken: mapboxToken,
      styleUrls: {
        light: 'mapbox://styles/mapbox/light-v11',
        dark: 'mapbox://styles/mapbox/dark-v11',
      },
    },
    protomaps: {
      ...(protomapsKey ? { apiKey: protomapsKey } : {}),
      ...(protomapsPmtilesUrl ? { pmtilesUrl: protomapsPmtilesUrl } : {}),
    },
    stadia: { apiKey: stadiaKey },
    here: { apiKey: hereKey },
    tomtom: { apiKey: tomtomKey },
    azure: { apiKey: azureKey },
    esri: { apiKey: esriKey },
  });

  if (useFullUi) {
    await import('../../src/ui/index.ts');
  } else {
    await import('../../src/ui/elements-lite.ts');
    if (elements.length > 0) {
      await Promise.all(
        elements.map((key) => {
          const load = ELEMENT_LOADERS[key];
          if (!load) throw new Error(`Unknown demo element: ${key}`);
          return load();
        })
      );
    }
  }

  return {
    maptilerKey,
    mapboxToken,
    stadiaKey,
    hereKey,
    tomtomKey,
    azureKey,
    esriKey,
    protomapsKey,
    protomapsPmtilesUrl,
    credentials: PROVIDER_CREDENTIAL_INPUTS.map((input) => ({ ...input })),
  };
}
