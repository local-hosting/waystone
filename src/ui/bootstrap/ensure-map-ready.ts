/**
 * Lazy waystone map bootstrap — UI providers, MapTiler SDK, optional Mapbox API.
 */

import type * as MapTilerSdkNamespace from '@maptiler/sdk';
import type { MapTilerTransformRequest } from '../config/maptiler-dev-proxy';
import type { UIProviderId } from '../providers/types';
import { waystoneNotify } from '@local-hosting/waystone/core';

const bootstrapLog = waystoneNotify('bootstrap');

export type MapReadyPhaseHandler = (phase: string, elapsedMs?: number) => void;

export type EnsureMapReadyOptions = {
  /** Preferred interactive backend. Defaults to MapTiler. */
  provider?: UIProviderId;
  /** Use OpenFreeMap when a preferred Mapbox or MapTiler provider has no credentials. */
  allowCredentiallessFallback?: boolean;
  maptiler?: {
    apiKey?: string;
    transformRequest?: MapTilerTransformRequest | null;
    initTimeoutMs?: number;
  };
  mapbox?: {
    accessToken?: string;
    /** Single style URI override (locks light/dark unless styleUrls is set). */
    styleUrl?: string;
    /** Theme-keyed style URIs (e.g. Corio light/dark). */
    styleUrls?: { light?: string; dark?: string };
    defer?: boolean;
    idleTimeoutMs?: number;
  };
  protomaps?: {
    apiKey?: string;
    styleUrl?: string;
    pmtilesUrl?: string;
    labelLanguage?: string;
  };
  maplibre?: {
    apiKey?: string;
    styleUrl?: string;
    styleUrls?: { light?: string; dark?: string };
  };
  /** Geocoding/isochrone API routers — false for map-only embeds (skips node-only env in browser). */
  apiRouters?: boolean | 'defer';
  importThemeCss?: boolean;
  onPhase?: MapReadyPhaseHandler;
  /** Register `ws-map-collection` (home grids, pooled previews). Default false — `elements-lite` only. */
  registerMapCollection?: boolean;
};

export type ResolveMapProviderOptions = {
  preferredProvider: UIProviderId;
  mapboxAccessToken?: string;
  maptilerApiKey?: string;
  allowCredentiallessFallback?: boolean;
};

/** Resolve provider preferences and credential fallbacks for Waystone map consumers. */
export function resolveMapProvider(options: ResolveMapProviderOptions): UIProviderId {
  const { preferredProvider } = options;
  if (preferredProvider !== 'mapbox' && preferredProvider !== 'maptiler') {
    return preferredProvider;
  }

  const hasMapbox = Boolean(options.mapboxAccessToken?.trim());
  const hasMaptiler = Boolean(options.maptilerApiKey?.trim());

  if (preferredProvider === 'mapbox' && hasMapbox) return 'mapbox';
  if (preferredProvider === 'maptiler' && hasMaptiler) return 'maptiler';
  if (hasMapbox) return 'mapbox';
  if (hasMaptiler) return 'maptiler';
  if (options.allowCredentiallessFallback) return 'open-maps';
  return preferredProvider;
}

type MapTilerSdkModule = typeof MapTilerSdkNamespace;

let readyPromise: Promise<void> | null = null;
let mapboxReadyPromise: Promise<void> | null = null;
let mapTilerSdkPromise: Promise<MapTilerSdkModule> | null = null;
let mapTilerSdkApiKey: string | undefined;

function phase(onPhase: MapReadyPhaseHandler | undefined, name: string, start?: number): void {
  if (!onPhase) return;
  onPhase(name, start !== undefined ? performance.now() - start : undefined);
}

/** Apply SPA-safe MapTiler SDK config (telemetry/caching off, window global). */
export function applyMapTilerSdkConfig(maptilerModule: MapTilerSdkModule, apiKey?: string): void {
  if (apiKey && maptilerModule.config) {
    maptilerModule.config.apiKey = apiKey;
  }
  const config = maptilerModule.config as
    | (typeof maptilerModule.config & { cacheApiRequests?: boolean })
    | undefined;
  if (config) {
    config.telemetry = false;
    config.caching = false;
    config.session = false;
    config.cacheApiRequests = false;
  }
  if (typeof window !== 'undefined') {
    (window as Window & { maptilersdk?: MapTilerSdkModule }).maptilersdk = maptilerModule;
  }
}

/** Start MapTiler SDK download/parse (separate chunk from waystone core). */
export function prefetchMapTilerSdk(apiKey?: string): Promise<MapTilerSdkModule> {
  if (apiKey) mapTilerSdkApiKey = apiKey;
  if (!mapTilerSdkPromise) {
    const key = apiKey ?? mapTilerSdkApiKey;
    mapTilerSdkPromise = import('@maptiler/sdk').then((module) => {
      applyMapTilerSdkConfig(module, key);
      return module;
    });
  }
  return mapTilerSdkPromise;
}

async function initMapboxProvider(accessToken?: string, maptilerApiKey?: string): Promise<void> {
  try {
    const { ensureCapabilityRoutersReady } = await import(
      '@local-hosting/waystone/service/builtins'
    );
    await ensureCapabilityRoutersReady({
      mapboxAccessToken: accessToken,
      maptilerApiKey,
    });
  } catch (err) {
    bootstrapLog.warn('Failed to initialize API capability routers', err);
  }
}

/** Ensure Mapbox API provider is ready (needed for live isochrones). */
export function ensureMapboxApiReady(accessToken?: string, maptilerApiKey?: string): Promise<void> {
  if (!mapboxReadyPromise) {
    mapboxReadyPromise = initMapboxProvider(accessToken, maptilerApiKey);
  }
  return mapboxReadyPromise;
}

async function registerProtomaps(
  protomaps: NonNullable<EnsureMapReadyOptions['protomaps']>,
  asDefault: boolean
): Promise<void> {
  const { configure, registerUIProvider, setUIProvider, getUIProviderByName } = await import(
    '../providers/registry'
  );
  const { ProtomapsUIProvider } = await import('../providers/protomaps-provider');
  configure({ protomaps });
  if (!getUIProviderByName('protomaps')) {
    registerUIProvider('protomaps', new ProtomapsUIProvider());
  }
  if (!asDefault) return;
  await setUIProvider('protomaps', protomaps);
}

async function initMapProvider(options: EnsureMapReadyOptions): Promise<void> {
  const totalStart = performance.now();
  phase(options.onPhase, 'init start');

  if (typeof document !== 'undefined') {
    const { reconcileLiveMapCountFromDom } = await import(
      '../components/elements/map/lifecycle/map-webgl-budget'
    );
    reconcileLiveMapCountFromDom(document);
  }

  const providerId = resolveMapProvider({
    preferredProvider: options.provider ?? 'maptiler',
    mapboxAccessToken: options.mapbox?.accessToken,
    maptilerApiKey: options.maptiler?.apiKey,
    allowCredentiallessFallback: options.allowCredentiallessFallback,
  });
  const maptiler = options.maptiler;
  const apiKey = maptiler?.apiKey;
  const maptilerConfig = apiKey
    ? {
        apiKey,
        ...(maptiler?.transformRequest ? { transformRequest: maptiler.transformRequest } : {}),
      }
    : null;

  const waystoneStep = performance.now();
  await import('../elements-lite');
  const { configure, registerUIProvider, setUIProvider, getUIProviderByName } = await import(
    '../providers/registry'
  );
  phase(options.onPhase, 'waystone core', waystoneStep);

  const mapboxOpts = options.mapbox;
  if (mapboxOpts?.accessToken || mapboxOpts?.styleUrl || mapboxOpts?.styleUrls) {
    configure({
      mapbox: {
        ...(mapboxOpts.accessToken ? { accessToken: mapboxOpts.accessToken } : {}),
        ...(mapboxOpts.styleUrl ? { styleUrl: mapboxOpts.styleUrl } : {}),
        ...(mapboxOpts.styleUrls ? { styleUrls: mapboxOpts.styleUrls } : {}),
      },
    });
  }

  if (providerId === 'protomaps') {
    const protomapsStep = performance.now();
    const cssImports: Promise<unknown>[] = [];
    if (options.importThemeCss !== false) {
      const { ensureMaplibreGlCss } = await import('../utils/map-provider-css');
      cssImports.push(import('../theme.css'));
      cssImports.push(ensureMaplibreGlCss());
    }
    await Promise.all(cssImports);
    if (options.protomaps) {
      await registerProtomaps(options.protomaps, true);
    } else {
      bootstrapLog.warn('Protomaps config not set — Protomaps features disabled');
    }
    phase(options.onPhase, 'protomaps provider', protomapsStep);
  } else if (maptilerConfig) {
    configure({ maptiler: maptilerConfig });
  }

  if (providerId === 'mapbox') {
    const mapboxStep = performance.now();
    const { MapboxUIProvider } = await import('../providers/mapbox-provider');
    const { ensureMapboxGlCss } = await import('../utils/map-provider-css');
    const cssImports: Promise<unknown>[] = [];
    if (options.importThemeCss !== false) {
      cssImports.push(import('../theme.css'));
      cssImports.push(ensureMapboxGlCss());
    }
    await Promise.all(cssImports);

    const mapboxUiConfig = {
      ...(mapboxOpts?.accessToken ? { accessToken: mapboxOpts.accessToken } : {}),
      ...(mapboxOpts?.styleUrl ? { styleUrl: mapboxOpts.styleUrl } : {}),
      ...(mapboxOpts?.styleUrls ? { styleUrls: mapboxOpts.styleUrls } : {}),
    };
    if (!mapboxUiConfig.accessToken) {
      bootstrapLog.warn('Mapbox accessToken not set — Mapbox basemap disabled');
    } else {
      if (!getUIProviderByName('mapbox')) {
        registerUIProvider('mapbox', new MapboxUIProvider());
      }
      await setUIProvider('mapbox', mapboxUiConfig).catch((err) => {
        bootstrapLog.warn('Failed to initialize Mapbox UI provider', err);
      });
    }
    phase(options.onPhase, 'mapbox provider', mapboxStep);

    if (options.protomaps) {
      await registerProtomaps(options.protomaps, false);
    }
  } else if (
    ['openfreemap', 'open-maps', 'carto', 'stadia', 'esri', 'here', 'tomtom', 'azure', 'osm', 'overture'].includes(providerId)
  ) {
    const { ensureMaplibreGlCss } = await import('../utils/map-provider-css');
    const { MapLibreStyleUIProvider } = await import('../providers/maplibre-style-provider');
    const cssImports: Promise<unknown>[] = [];
    if (options.importThemeCss !== false) {
      cssImports.push(import('../theme.css'));
      cssImports.push(ensureMaplibreGlCss());
    }
    await Promise.all(cssImports);
    const config = {
      ...(options.maplibre?.apiKey ? { apiKey: options.maplibre.apiKey } : {}),
      ...(options.maplibre?.styleUrl ? { styleUrl: options.maplibre.styleUrl } : {}),
      ...(options.maplibre?.styleUrls ? { styleUrls: options.maplibre.styleUrls } : {}),
    };
    configure({ [providerId]: config });
    if (!getUIProviderByName(providerId)) {
      registerUIProvider(providerId, new MapLibreStyleUIProvider(providerId));
    }
    await setUIProvider(providerId, config);
  } else if (providerId !== 'protomaps') {
    const { MapTilerUIProvider } = await import('../providers/maptiler-provider');
    const maptilerStep = performance.now();
    const cssStep = performance.now();

    const cssImports: Promise<unknown>[] = [];
    if (options.importThemeCss !== false) {
      cssImports.push(import('../theme.css'));
      cssImports.push(import('@maptiler/sdk/dist/maptiler-sdk.css'));
    }

    await Promise.all([
      prefetchMapTilerSdk(apiKey).then(() => phase(options.onPhase, 'maptiler sdk', maptilerStep)),
      cssImports.length
        ? Promise.all(cssImports).then(() => phase(options.onPhase, 'css', cssStep))
        : Promise.resolve(),
    ]);

    const providerStep = performance.now();
    if (apiKey && maptilerConfig) {
      let maptilerProvider = getUIProviderByName('maptiler');
      if (!maptilerProvider) {
        maptilerProvider = new MapTilerUIProvider();
        registerUIProvider('maptiler', maptilerProvider);
      }
      const timeoutMs = maptiler?.initTimeoutMs ?? 8000;
      await Promise.race([
        setUIProvider('maptiler', maptilerConfig).catch((err) => {
          bootstrapLog.warn('Failed to initialize MapTiler UI provider', err);
        }),
        new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
      ]);
    } else if (!apiKey) {
      bootstrapLog.warn('MapTiler apiKey not set — MapTiler features disabled');
    }
    phase(options.onPhase, 'maptiler provider', providerStep);

    if (options.protomaps) {
      await registerProtomaps(options.protomaps, false);
    }
  }

  const apiRouters = options.apiRouters ?? 'defer';
  if (apiRouters !== false) {
    const mapbox = options.mapbox;
    if (apiRouters === 'defer' && mapbox?.defer !== false) {
      const idleTimeout = mapbox?.idleTimeoutMs ?? 5000;
      const runMapbox = () => {
        void ensureMapboxApiReady(mapbox?.accessToken, apiKey ?? undefined);
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(runMapbox, { timeout: idleTimeout });
      } else {
        setTimeout(runMapbox, 0);
      }
    } else {
      await initMapboxProvider(mapbox?.accessToken, apiKey ?? undefined);
    }
  }

  if (options.registerMapCollection) {
    await import('../components/elements/map-collection/map-collection');
  }

  phase(options.onPhase, 'init done', totalStart);
}

/**
 * Ensure waystone custom elements are registered and MapTiler is initialised.
 * Cached — resolves immediately on subsequent calls with the same options shape.
 */
export function ensureMapReady(options: EnsureMapReadyOptions = {}): Promise<void> {
  if (!readyPromise) {
    readyPromise = initMapProvider(options);
  }
  return readyPromise;
}

/** Reset cached bootstrap (tests only). */
export function resetMapReadyForTests(): void {
  readyPromise = null;
  mapboxReadyPromise = null;
  mapTilerSdkPromise = null;
  mapTilerSdkApiKey = undefined;
}
