import { describe, expect, it, vi } from 'vitest';
import { createMapRuntime } from '../../../../core/utils/map-runtime';
import { MapPublicNav } from '../../../components/elements/map/map-public-nav';
import { mountWaystoneMap } from '../../../runtime';
import {
  clearUIProviders,
  registerUIProvider,
} from '../../../providers/registry';
import type { BaseUIProvider, MapInstance } from '../../../providers/types';

const PROVIDER_IDS = ['protomaps', 'open-maps', 'maptiler', 'mapbox'] as const;

function createMapStub() {
  return {
    getCenter: vi.fn(() => ({ lat: 40.7128, lng: -74.006 })),
    getZoom: vi.fn(() => 11),
    getPitch: vi.fn(() => 0),
    getBearing: vi.fn(() => 0),
    on: vi.fn(),
    off: vi.fn(),
    remove: vi.fn(),
    jumpTo: vi.fn(),
  } as unknown as MapInstance;
}

function createProvider(id: string): BaseUIProvider {
  return {
    getName: () => id,
    initialize: vi.fn(async () => {}),
    createMap: vi.fn(async () => createMapStub()),
    createControl: vi.fn(() => null),
    createMarker: vi.fn(() => null),
    createPopup: vi.fn(() => null),
    getSDK: vi.fn(() => null),
    getCssUrl: vi.fn(() => null),
    getCapabilities: vi.fn(() => ['camera', 'selection', 'layers', 'sources']),
  };
}

function createRuntime(providerId: string) {
  return createMapRuntime({
    document: {
      id: 'main',
      camera: {
        center: [-74.006, 40.7128],
        zoom: 11,
        pitch: 0,
        bearing: 0,
      },
      theme: 'light',
      layers: {},
      sources: {},
    },
    mode: 'ui',
    provider: providerId,
    providers: PROVIDER_IDS.map((id) => ({
      id,
      capabilities: ['camera', 'selection', 'layers', 'sources'],
    })),
  });
}

describe('provider switching symmetry', () => {
  it('switching Open Maps to Protomaps removes the OpenFreeMap style override', async () => {
    const oldMap = createMapStub();
    const newMap = createMapStub();
    const attributes = new Map<string, string>([
      ['provider', 'protomaps'],
      ['style-url', 'https://tiles.openfreemap.org/styles/bright'],
    ]);
    const fake = {
      map: oldMap as MapInstance | null,
      getAttribute: vi.fn((name: string) => attributes.get(name) ?? null),
      setAttribute: vi.fn((name: string, value: string) => attributes.set(name, value)),
      removeAttribute: vi.fn((name: string) => attributes.delete(name)),
      dispatchEvent: vi.fn(() => true),
      teardownMapInstance: vi.fn(async () => {
        fake.map = null;
      }),
      initializeMap: vi.fn(async () => {
        fake.map = newMap;
      }),
    };

    const switched = await MapPublicNav.prototype.setProvider.call(
      fake as never,
      'protomaps',
      undefined,
    );

    expect(switched).toBe(true);
    expect(attributes.get('provider')).toBe('protomaps');
    expect(attributes.has('style-url')).toBe(false);
  });

  it('MapElement.setProvider recreates for every provider and preserves camera', async () => {
    for (const providerId of PROVIDER_IDS) {
      const oldMap = createMapStub();
      const newMap = createMapStub();
      const attributes = new Map<string, string>([['provider', 'protomaps']]);
      const fake = {
        map: oldMap as MapInstance | null,
        getAttribute: vi.fn((name: string) => attributes.get(name) ?? null),
        setAttribute: vi.fn((name: string, value: string) => attributes.set(name, value)),
        removeAttribute: vi.fn((name: string) => attributes.delete(name)),
        dispatchEvent: vi.fn(() => true),
        teardownMapInstance: vi.fn(async () => {
          fake.map = null;
        }),
        initializeMap: vi.fn(async () => {
          fake.map = newMap;
        }),
      };

      const styleUrl =
        providerId === 'open-maps'
          ? 'https://tiles.openfreemap.org/styles/bright'
          : undefined;
      const switched = await MapPublicNav.prototype.setProvider.call(
        fake as never,
        providerId,
        styleUrl,
      );

      expect(switched).toBe(true);
      expect(fake.teardownMapInstance).toHaveBeenCalledWith({ markFrozen: false });
      expect(fake.initializeMap).toHaveBeenCalledOnce();
      expect(attributes.get('provider')).toBe(providerId);
      expect(attributes.get('style-url')).toBe(styleUrl);
      expect(attributes.get('lat')).toBe('40.7128');
      expect(attributes.get('lng')).toBe('-74.006');
      expect(attributes.get('zoom')).toBe('11');
      expect(attributes.get('pitch')).toBe('0');
      expect(attributes.get('bearing')).toBe('0');
      expect(newMap.jumpTo).toHaveBeenCalledWith({
        center: [-74.006, 40.7128],
        zoom: 11,
        pitch: 0,
        bearing: 0,
      });
    }
  });

  it('mountWaystoneMap switchProvider recreates every provider pair', async () => {
    for (const initialId of PROVIDER_IDS) {
      for (const nextId of PROVIDER_IDS) {
        clearUIProviders();
        const providers = new Map(PROVIDER_IDS.map((id) => [id, createProvider(id)]));
        for (const [id, provider] of providers) {
          registerUIProvider(id, provider);
        }

        const runtime = createRuntime(initialId);
        const container = document.createElement('div');
        const mounted = await mountWaystoneMap({
          runtime,
          providerId: initialId,
          container,
          provider: providers.get(initialId),
        });

        const previousMap = mounted.getMap();
        const createMapCountBeforeSwitch =
          vi.mocked(providers.get(nextId)?.createMap).mock.calls.length;
        await mounted.switchProvider(nextId, providers.get(nextId));

        expect(previousMap?.remove).toHaveBeenCalledOnce();
        expect(mounted.providerId()).toBe(nextId);
        expect(mounted.getMap()).not.toBe(previousMap);
        expect(vi.mocked(providers.get(nextId)?.createMap).mock.calls.length).toBe(
          createMapCountBeforeSwitch + 1,
        );
        mounted.destroy();
      }
    }
  });
});
