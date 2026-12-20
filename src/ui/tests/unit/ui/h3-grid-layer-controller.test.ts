import { describe, expect, it, vi } from 'vitest';
import { createH3GridLayerController } from '../../../utils/h3-grid-layer-controller';

function createController() {
  return createH3GridLayerController({
    sourceId: 'test-h3-grid',
    fillLayerId: 'test-h3-grid-fill',
    fillLayer: {
      id: 'test-h3-grid-fill',
      type: 'fill',
      source: 'test-h3-grid',
    },
  });
}

describe('h3-grid-layer-controller', () => {
  it('skips ensureLayers until map style is loaded', () => {
    const controller = createController();
    const addSource = vi.fn();
    const addLayer = vi.fn();

    controller.ensureLayers({
      isStyleLoaded: () => false,
      getSource: () => undefined,
      addSource,
      getLayer: () => undefined,
      addLayer,
    });

    expect(addSource).not.toHaveBeenCalled();
    expect(addLayer).not.toHaveBeenCalled();
  });

  it('retries ensureLayers on idle when the style is still loading', () => {
    const controller = createController();
    const addSource = vi.fn();
    const addLayer = vi.fn();
    let styleLoaded = false;
    let idle: (() => void) | undefined;
    const map = {
      isStyleLoaded: () => styleLoaded,
      once: (_event: string, handler: () => void) => {
        idle = handler;
      },
      getSource: () => undefined,
      addSource,
      getLayer: () => undefined,
      addLayer,
    };

    controller.ensureLayers(map);
    expect(addSource).not.toHaveBeenCalled();
    styleLoaded = true;
    idle?.();
    expect(addSource).toHaveBeenCalledOnce();
    expect(addLayer).toHaveBeenCalledOnce();
  });

  it('seeds the deferred source with data set while the style was loading', () => {
    const controller = createController();
    const addSource = vi.fn();
    let styleLoaded = false;
    let idle: (() => void) | undefined;
    const map = {
      isStyleLoaded: () => styleLoaded,
      once: (_event: string, handler: () => void) => {
        idle = handler;
      },
      getSource: () => undefined,
      addSource,
      getLayer: () => undefined,
      addLayer: vi.fn(),
    };
    const data = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {},
          geometry: { type: 'Polygon' as const, coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
        },
      ],
    };

    controller.ensureLayers(map);
    controller.setData(map, data);
    styleLoaded = true;
    idle?.();

    expect(addSource).toHaveBeenCalledWith('test-h3-grid', { type: 'geojson', data });
  });

  it('adds source and fill layer after style load', () => {
    const controller = createController();
    const addSource = vi.fn();
    const addLayer = vi.fn();

    controller.ensureLayers({
      isStyleLoaded: () => true,
      getSource: () => undefined,
      addSource,
      getLayer: () => undefined,
      addLayer,
    });

    expect(addSource).toHaveBeenCalledWith('test-h3-grid', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    expect(addLayer).toHaveBeenCalled();
  });
});
