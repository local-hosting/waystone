import type {
  MapDocument,
  MapProviderAdapter,
  MapRuntime,
  MapViewAdapter,
} from '@local-hosting/waystone/core/map-runtime';
import { readViewportBounds } from '@local-hosting/waystone/core/viewport';
import type {
  BaseUIProvider,
  MapInstance,
  MapOptions,
  UIProviderConfig,
} from './providers/types';
import {
  getUIProviderByName,
  registerUIProvider,
  setUIProvider,
} from './providers/registry';
import { setMapStyleOnceReady } from './components/elements/map/style/preserve-custom-style-overlays';

export type MountWaystoneMapOptions = {
  runtime: MapRuntime;
  providerId: string;
  container: HTMLElement;
  provider?: BaseUIProvider;
  config?: UIProviderConfig;
  mapOptions?: Partial<MapOptions>;
};

export type MountedWaystoneMap = {
  runtime: MapRuntime;
  providerId: () => string;
  getMap: () => MapInstance | null;
  switchProvider: (providerId: string, provider?: BaseUIProvider, config?: UIProviderConfig) => Promise<void>;
  destroy: () => void;
};

function mapOptionsFromDocument(document: MapDocument, options: Partial<MapOptions> = {}): MapOptions {
  return {
    container: options.container,
    lat: document.camera.center[1],
    lng: document.camera.center[0],
    zoom: document.camera.zoom,
    pitch: document.camera.pitch,
    bearing: document.camera.bearing,
    ...options,
  };
}

function readCameraFromMap(map: MapInstance): MapDocument['camera'] | null {
  const center = map.getCenter?.();
  const zoom = map.getZoom?.();
  if (!center || typeof zoom !== 'number' || !Number.isFinite(zoom)) return null;
  return {
    center: [center.lng, center.lat],
    zoom,
    pitch: map.getPitch?.() ?? 0,
    bearing: map.getBearing?.() ?? 0,
  };
}

function createViewAdapter(
  getMap: () => MapInstance | null,
  provider: BaseUIProvider,
): MapViewAdapter {
  return {
    readCamera: () => {
      const map = getMap();
      return map ? readCameraFromMap(map) : null;
    },
    readViewport: () => {
      const map = getMap();
      if (!map) return null;
      return readViewportBounds(map);
    },
    apply: async (document, change) => {
      const map = getMap();
      if (!map) return;

      if (change?.event.patch && typeof change.event.patch === 'object') {
        const patch = change.event.patch as { type?: string; immediate?: boolean };
        if (patch.type === 'camera.set' || patch.type === 'camera.fitBounds') {
          const move = (map as unknown as {
            jumpTo?: (options: Record<string, unknown>) => void;
            easeTo?: (options: Record<string, unknown>) => void;
          });
          const options = {
            center: document.camera.center,
            zoom: document.camera.zoom,
            pitch: document.camera.pitch,
            bearing: document.camera.bearing,
            duration: patch.type === 'camera.set' ? 400 : 800,
            essential: true,
          };
          if (patch.type === 'camera.set' && patch.immediate) {
            move.jumpTo?.(options);
          } else if (move.easeTo) {
            move.easeTo(options);
          } else {
            move.jumpTo?.(options);
          }
        }
      }

      const layerMap = map as unknown as {
        setLayoutProperty?: (layerId: string, name: string, value: unknown) => void;
        getLayer?: (layerId: string) => unknown;
      };
      for (const layer of Object.values(document.layers)) {
        try {
          if (layerMap.getLayer && !layerMap.getLayer(layer.id)) continue;
          layerMap.setLayoutProperty?.(
            layer.id,
            'visibility',
            layer.visible ? 'visible' : 'none',
          );
        } catch {
          // Style may be mid-swap.
        }
      }

      if (document.theme) {
        const styleName = String(document.theme);
        let style: string | Record<string, unknown> | null = null;
        if (provider.resolveStyleForTheme) {
          style = await provider.resolveStyleForTheme(styleName);
        } else if (provider.getStyleForTheme) {
          style = provider.getStyleForTheme(styleName);
        }
        if (style) {
          setMapStyleOnceReady(
            map as unknown as {
              setStyle?: (
                next: unknown,
                options?: object,
              ) => void
            },
            style,
          )
        }
      }
    },
  };
}

export async function mountWaystoneMap(options: MountWaystoneMapOptions): Promise<MountedWaystoneMap> {
  const snapshot = options.runtime.getSnapshot();
  if (options.provider) {
    registerUIProvider(options.providerId, options.provider);
  }

  const provider = getUIProviderByName(options.providerId);
  if (!provider) {
    throw new Error(`Waystone UI provider "${options.providerId}" is not registered`);
  }
  await setUIProvider(options.providerId, options.config);

  let currentProviderId = options.providerId;
  let currentProvider = provider;
  let map = await provider.createMap(
    options.container,
    mapOptionsFromDocument(snapshot, {
      ...options.mapOptions,
      container: options.container,
    }),
  );
  let moveendHandler: (() => void) | null = null;

  const getMap = (): MapInstance | null => map;
  let view = createViewAdapter(getMap, currentProvider);

  const registerAndAttach = async (): Promise<void> => {
    const adapter: MapProviderAdapter = {
      id: currentProviderId,
      capabilities: currentProvider.getCapabilities(),
      view,
    };
    options.runtime.registerProvider(adapter);
    await options.runtime.setProvider(currentProviderId, { source: 'ui' });
  };

  await registerAndAttach();

  moveendHandler = () => {
    const liveMap = getMap();
    if (!liveMap) return;
    const camera = readCameraFromMap(liveMap);
    const viewport = readViewportBounds(liveMap);
    if (!camera) return;
    const document = options.runtime.getSnapshot();
    options.runtime.syncFromProvider(
      {
        ...document,
        camera,
        viewport: viewport ?? document.viewport,
      },
      { source: 'ui' },
    );
  };
  (map as unknown as { on?: (event: string, handler: () => void) => void }).on?.(
    'moveend',
    moveendHandler,
  );

  const mounted: MountedWaystoneMap = {
    runtime: options.runtime,
    providerId: () => currentProviderId,
    getMap,
    switchProvider: async (providerId, providerInstance, config) => {
      if (providerInstance) {
        registerUIProvider(providerId, providerInstance);
      }
      const nextProvider = getUIProviderByName(providerId);
      if (!nextProvider) {
        throw new Error(`Waystone UI provider "${providerId}" is not registered`);
      }
      await setUIProvider(providerId, config);

      const liveMap = getMap();
      if (moveendHandler) {
        (liveMap as unknown as { off?: (event: string, handler: () => void) => void }).off?.(
          'moveend',
          moveendHandler,
        );
      }
      (liveMap as unknown as { remove?: () => void }).remove?.();

      const document = options.runtime.getSnapshot();
      map = await nextProvider.createMap(
        options.container,
        mapOptionsFromDocument(document, {
          ...options.mapOptions,
          container: options.container,
        }),
      );

      currentProviderId = providerId;
      currentProvider = nextProvider;
      view = createViewAdapter(getMap, currentProvider);
      await registerAndAttach();

      moveendHandler = () => {
        const nextLiveMap = getMap();
        if (!nextLiveMap) return;
        const camera = readCameraFromMap(nextLiveMap);
        const viewport = readViewportBounds(nextLiveMap);
        if (!camera) return;
        const current = options.runtime.getSnapshot();
        options.runtime.syncFromProvider(
          { ...current, camera, viewport: viewport ?? current.viewport },
          { source: 'ui' },
        );
      };
      (map as unknown as { on?: (event: string, handler: () => void) => void }).on?.(
        'moveend',
        moveendHandler,
      );
    },
    destroy: () => {
      if (moveendHandler) {
        (map as unknown as { off?: (event: string, handler: () => void) => void }).off?.(
          'moveend',
          moveendHandler,
        );
      }
      (map as unknown as { remove?: () => void }).remove?.();
      options.runtime.detachView();
    },
  };

  return mounted;
}
