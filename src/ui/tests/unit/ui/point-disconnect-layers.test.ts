import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '../../../components/elements/point/point-visual';
import { selectMapPoint, setMapPoints } from '../../../utils/map-points';

class MockMap {
  sources = new Map<string, unknown>();
  layers = new Map<string, unknown>();
  styleReady = true;
  private listeners = new Map<string, Array<() => void>>();

  addSource(id: string, source: unknown): void {
    this.sources.set(id, source);
  }

  addLayer(layer: { id: string }): void {
    this.layers.set(layer.id, layer);
  }

  removeSource(id: string): void {
    this.sources.delete(id);
  }

  removeLayer(id: string): void {
    this.layers.delete(id);
  }

  getSource(id: string): unknown {
    return this.sources.get(id);
  }

  getLayer(id: string): unknown {
    return this.layers.get(id);
  }

  getStyle(): { sources: Record<string, unknown>; layers: unknown[] } {
    return { sources: Object.fromEntries(this.sources), layers: [...this.layers.values()] };
  }

  isStyleLoaded(): boolean {
    return this.styleReady;
  }

  loaded(): boolean {
    return this.styleReady;
  }

  on(event: string, handler: () => void): void {
    const handlers = this.listeners.get(event) ?? [];
    handlers.push(handler);
    this.listeners.set(event, handlers);
  }

  off(event: string, handler: () => void): void {
    const handlers = this.listeners.get(event) ?? [];
    this.listeners.set(
      event,
      handlers.filter((candidate) => candidate !== handler)
    );
  }

  once(event: string, handler: () => void): void {
    const wrapped = () => {
      this.off(event, wrapped);
      handler();
    };
    this.on(event, wrapped);
  }

  emit(event: string): void {
    for (const handler of this.listeners.get(event) ?? []) handler();
  }

  moveLayer(): void {}

  pointLayerIds(): string[] {
    return [...this.layers.keys()].filter((id) => id.startsWith('point-layer-') && !id.includes('-selected'));
  }

  selectedLayerIds(): string[] {
    return [...this.layers.keys()].filter((id) => id.includes('-selected'));
  }

  pointSourceIds(): string[] {
    return [...this.sources.keys()].filter((id) => id.startsWith('point-source-'));
  }
}

class FakeMapElement extends HTMLElement {
  map: MockMap | null = null;
  getMap(): MockMap | null {
    return this.map;
  }
  async whenStyleReady(): Promise<void> {}
}

if (!customElements.get('ws-map')) {
  customElements.define('ws-map', FakeMapElement);
}

async function flushFrames(count = 3): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
}

describe('ws-point disconnect layers', () => {
  let mapElement: FakeMapElement;
  let mockMap: MockMap;

  beforeEach(async () => {
    await customElements.whenDefined('ws-point');
    mockMap = new MockMap();
    mapElement = document.createElement('ws-map') as FakeMapElement;
    mapElement.map = mockMap;
    document.body.appendChild(mapElement);
  });

  afterEach(() => {
    mapElement.remove();
  });

  it('does not paint after disconnect before the deferred addPoint frame', async () => {
    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    setMapPoints(mapElement, []);
    await flushFrames();

    expect(mapElement.querySelectorAll('ws-point')).toHaveLength(0);
    expect(mockMap.pointLayerIds()).toEqual([]);
    expect(mockMap.pointSourceIds()).toEqual([]);
  });

  it('clears selected ring and shadow when a selected point is removed', async () => {
    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    await flushFrames();
    expect(mockMap.pointLayerIds()).toHaveLength(1);

    selectMapPoint(mapElement, { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 });
    await flushFrames();
    expect(mockMap.selectedLayerIds().length).toBeGreaterThan(0);

    setMapPoints(mapElement, []);
    await flushFrames();

    expect(mockMap.pointLayerIds()).toEqual([]);
    expect(mockMap.selectedLayerIds()).toEqual([]);
    expect(mockMap.pointSourceIds()).toEqual([]);
  });

  it('paints replacement points after an earlier set is removed', async () => {
    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    await flushFrames();
    expect(mockMap.pointLayerIds()).toHaveLength(1);

    setMapPoints(mapElement, [
      { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 },
      { name: 'Eugene Hauptmann', lat: 42.3554, lng: -71.0605 },
    ]);
    await flushFrames();

    expect(mapElement.querySelectorAll('ws-point')).toHaveLength(2);
    expect(mockMap.pointLayerIds()).toHaveLength(2);
    expect(mockMap.pointSourceIds()).toHaveLength(2);
  });

  it('paints replacement points after loaded() drops and idle fires', async () => {
    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    await flushFrames();
    expect(mockMap.pointLayerIds()).toHaveLength(1);

    mockMap.styleReady = false;
    setMapPoints(mapElement, [
      { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 },
      { name: 'Eugene Hauptmann', lat: 42.3554, lng: -71.0605 },
    ]);
    await flushFrames();
    expect(mockMap.pointLayerIds()).toEqual([]);

    mockMap.styleReady = true;
    mockMap.emit('idle');
    await flushFrames();

    expect(mapElement.querySelectorAll('ws-point')).toHaveLength(2);
    expect(mockMap.pointLayerIds()).toHaveLength(2);
  });

  it('restores the selected ring after replacement points paint', async () => {
    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    await flushFrames();
    selectMapPoint(mapElement, { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 });
    await flushFrames();
    expect(mockMap.selectedLayerIds().length).toBeGreaterThan(0);

    setMapPoints(mapElement, [{ name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 }]);
    selectMapPoint(mapElement, { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 });
    await flushFrames();

    expect(mockMap.pointLayerIds()).toHaveLength(1);
    expect(mockMap.selectedLayerIds().length).toBeGreaterThan(0);
  });

  it('re-adds the point layer when the same element reconnects', async () => {
    setMapPoints(mapElement, [{ name: 'Eugene Hauptmann', lat: 42.3554, lng: -71.0605 }]);
    await flushFrames();
    const point = mapElement.querySelector('ws-point');
    expect(point).toBeTruthy();
    expect(mockMap.pointLayerIds()).toHaveLength(1);

    point?.remove();
    await flushFrames();
    expect(mockMap.pointLayerIds()).toEqual([]);

    mapElement.appendChild(point as HTMLElement);
    await flushFrames();
    expect(mockMap.pointLayerIds()).toHaveLength(1);
  });
});
