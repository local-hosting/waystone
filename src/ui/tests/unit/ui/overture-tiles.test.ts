import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('pmtiles', () => ({
  Protocol: class Protocol {
    tile = vi.fn();
  },
}));

import {
  buildOvertureArchiveUrl,
  buildOvertureLayer,
  registerOvertureLayerDatasets,
  unregisterOvertureLayerDatasets,
} from '../../../geojson-loader/overture-tiles';
import { resolveLayerDatasetMount } from '../../../geojson-loader/registry';
import { resetPmtilesProtocolForTests } from '../../../providers/pmtiles-protocol';
import { _resetRegistries, registerUIProvider } from '../../../providers/registry';
import type { BaseUIProvider } from '../../../providers/types';
import type {
  LayerDatasetContext,
  LayerDatasetMap,
} from '@local-hosting/waystone/core/types/layer-datasets';

function fakeMap() {
  const sources = new Map<string, Record<string, unknown>>();
  const layers = new Map<string, Record<string, unknown>>();
  return {
    sources,
    layers,
    getSource: vi.fn((id: string) => sources.get(id)),
    getLayer: vi.fn((id: string) => layers.get(id)),
    addSource: vi.fn((id: string, spec: Record<string, unknown>) => void sources.set(id, spec)),
    addLayer: vi.fn((layer: Record<string, unknown>) => void layers.set(layer.id as string, layer)),
    removeLayer: vi.fn((id: string) => void layers.delete(id)),
    removeSource: vi.fn((id: string) => void sources.delete(id)),
    setPaintProperty: vi.fn(),
  };
}

function layerElement(provider: string): HTMLElement {
  const mapEl = document.createElement('ws-map');
  mapEl.setAttribute('provider', provider);
  const layerEl = document.createElement('ws-layer');
  mapEl.appendChild(layerEl);
  return layerEl;
}

function context(
  dataset: string,
  map: ReturnType<typeof fakeMap>,
  overrides: Partial<LayerDatasetContext> = {}
): LayerDatasetContext {
  return {
    map: map as unknown as LayerDatasetMap,
    element: layerElement('maplibre-test'),
    dataset,
    options: {},
    ...overrides,
  };
}

describe('overture tiles', () => {
  const addProtocol = vi.fn();

  beforeEach(() => {
    registerUIProvider('maplibre-test', { getSDK: () => ({ addProtocol }) } as unknown as BaseUIProvider);
    registerUIProvider('mapbox-test', { getSDK: () => ({}) } as unknown as BaseUIProvider);
  });

  afterEach(() => {
    unregisterOvertureLayerDatasets();
    _resetRegistries();
    resetPmtilesProtocolForTests();
    addProtocol.mockReset();
    vi.restoreAllMocks();
  });

  it('builds per-theme archive urls under a release', () => {
    expect(buildOvertureArchiveUrl('buildings', '2026-11-18.0')).toBe(
      'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-11-18.0/buildings.pmtiles'
    );
    expect(buildOvertureArchiveUrl('places', '2026-11-18.0', 'https://tiles.example.com/overture/')).toBe(
      'https://tiles.example.com/overture/2026-11-18.0/places.pmtiles'
    );
  });

  it('targets the theme source layer with option-driven paint', () => {
    const layer = buildOvertureLayer(
      'transportation',
      { sourceId: 'src', layerId: 'lyr' },
      { lineColor: '#ff0000', minzoom: 10 }
    );
    expect(layer).toMatchObject({
      id: 'lyr',
      type: 'line',
      source: 'src',
      'source-layer': 'segment',
      minzoom: 10,
      paint: { 'line-color': '#ff0000' },
    });
  });

  it('mounts a pmtiles vector source and removes it on cleanup', async () => {
    registerOvertureLayerDatasets({ release: '2026-11-18.0' });
    const map = fakeMap();
    const handle = await resolveLayerDatasetMount('overture-buildings')!(
      context('overture-buildings', map)
    );

    expect(addProtocol).toHaveBeenCalledWith('pmtiles', expect.any(Function));
    expect(handle).toMatchObject({
      sourceId: 'ws-dataset-overture-buildings',
      layerId: 'ws-dataset-overture-buildings-fill',
    });
    expect(map.sources.get('ws-dataset-overture-buildings')).toMatchObject({
      type: 'vector',
      url: 'pmtiles://https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-11-18.0/buildings.pmtiles',
    });

    handle!.update?.({ fillOpacity: 0.2 });
    expect(map.setPaintProperty).toHaveBeenCalledWith(
      'ws-dataset-overture-buildings-fill',
      'fill-opacity',
      0.2
    );

    handle!.cleanup();
    expect(map.layers.size).toBe(0);
    expect(map.sources.size).toBe(0);
  });

  it('lets release and base-url attrs override registration defaults', async () => {
    registerOvertureLayerDatasets({ release: '2026-10-15.0' });
    const map = fakeMap();
    await resolveLayerDatasetMount('overture-places')!(
      context('overture-places', map, {
        options: { baseUrl: 'https://tiles.example.com', attrs: { release: '2026-11-18.0' } },
      })
    );
    expect(map.sources.get('ws-dataset-overture-places')?.url).toBe(
      'pmtiles://https://tiles.example.com/2026-11-18.0/places.pmtiles'
    );
  });

  it('uses the map element provider when this registry has no default', async () => {
    _resetRegistries();
    registerOvertureLayerDatasets({ release: '2026-11-18.0' });
    const map = fakeMap();
    const mapEl = document.createElement('ws-map') as HTMLElement & {
      getUIProvider: () => { getSDK: () => { addProtocol: typeof addProtocol } };
    };
    mapEl.setAttribute('provider', 'open-maps');
    mapEl.getUIProvider = () => ({ getSDK: () => ({ addProtocol }) });
    const layerEl = document.createElement('ws-layer');
    mapEl.appendChild(layerEl);

    const handle = await resolveLayerDatasetMount('overture-buildings')!(
      context('overture-buildings', map, { element: layerEl })
    );

    expect(handle?.sourceId).toBe('ws-dataset-overture-buildings');
    expect(addProtocol).toHaveBeenCalledWith('pmtiles', expect.any(Function));
  });

  it('skips mounting without a release or on a provider without addProtocol', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerOvertureLayerDatasets();
    const map = fakeMap();
    const mount = resolveLayerDatasetMount('overture-divisions')!;

    expect(await mount(context('overture-divisions', map))).toBeNull();
    expect(
      await mount(
        context('overture-divisions', map, {
          element: layerElement('mapbox-test'),
          options: { attrs: { release: '2026-11-18.0' } },
        })
      )
    ).toBeNull();
    expect(map.addSource).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
