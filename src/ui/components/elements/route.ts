/**
 * Waystone Route Component
 *
 * A colored road line, distance marks, and a vehicle that follows progress.
 *
 * Usage:
 * <ws-route points="[[-122.4,37.8],[-122.3,37.7]]" color="#2563eb" progress="0.4"></ws-route>
 */

import { MapChildElement } from '../map-child-element';
import {
  geotypeForStop,
  headingAlongLine,
  mixHexColors,
  pointAlongLine,
  pointsAlongLine,
  ROUTE_STOP_SPACING_METERS,
  sliceAlongLine,
} from '@local-hosting/waystone/core';
import { decodeHtmlImageAndAdd } from '../../utils/map-surface/map-style-images.ts';
import { makiDataUrl, makiImageId } from '../../icons/maki.ts';

function writeSource(map: MapChildElement['map'], sourceId: string, data: unknown): void {
  const source = map?.getSource?.(sourceId) as { setData?: (next: unknown) => void } | undefined;
  source?.setData?.(data);
}

/** The last stop flips to a colored disk and a white icon once the vehicle arrives. */
export function routeStopInk(
  index: number,
  count: number,
  progress: number,
  color: string,
): { fill: string; icon: string } {
  const arrived = progress >= 1 && count > 0 && index === count - 1;
  return { fill: arrived ? color : '#ffffff', icon: arrived ? '#ffffff' : color };
}

export class RouteElement extends MapChildElement {
  static observedAttributes = ['points', 'color', 'progress', 'width', 'marker', 'visible'];

  private sourceId = '';
  private lineLayerId = '';
  private trailSourceId = '';
  private trailLayerId = '';
  private pointSourceId = '';
  private pointLayerId = '';
  private pointIconLayerId = '';
  private vehicleSourceId = '';
  private vehicleLayerId = '';
  private bearing = 0;
  private lineCache: [number, number][] | null = null;
  private lineCacheKey: string | null = null;
  private paintedLineKey: string | null = null;
  private syncQueued = false;
  private loadedMaki = new Set<string>();

  override async connectedCallback(): Promise<void> {
    if (!this.sourceId) {
      const id = crypto.randomUUID();
      this.sourceId = `route-line-${id}`;
      this.lineLayerId = `route-line-layer-${id}`;
      this.trailSourceId = `route-trail-${id}`;
      this.trailLayerId = `route-trail-layer-${id}`;
      this.pointSourceId = `route-points-${id}`;
      this.pointLayerId = `route-points-layer-${id}`;
      this.pointIconLayerId = `route-points-icon-${id}`;
      this.vehicleSourceId = `route-vehicle-${id}`;
      this.vehicleLayerId = `route-vehicle-layer-${id}`;
    }
    await super.connectedCallback();
    this.isInitialized = true;
    this.waitForStyleLoaded(() => this.sync());
  }

  protected override async onMapReady(): Promise<void> {
    await super.onMapReady();
    this.waitForStyleLoaded(() => this.sync());
  }

  protected override onStyleLoad(): void {
    this.loadedMaki.clear();
    this.waitForStyleLoaded(() => this.sync());
  }

  override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null,
  ): void {
    if (!this.map || oldValue === newValue) return;
    if (name === 'visible') {
      this.applyVisibility();
      return;
    }
    if (name === 'points') this.lineCache = null;
    if (name === 'progress') {
      this.moveVehicle();
      return;
    }
    this.waitForStyleLoaded(() => this.sync());
  }

  override disconnectedCallback(): void {
    this.removeLayers();
    super.disconnectedCallback();
  }

  get points(): string | null {
    return this.getAttribute('points');
  }

  set points(value: string | number[][] | null) {
    if (value == null) this.removeAttribute('points');
    else this.setAttribute('points', typeof value === 'string' ? value : JSON.stringify(value));
  }

  get color(): string {
    return this.getAttribute('color') || '#2563eb';
  }

  set color(value: string) {
    this.setAttribute('color', value);
  }

  get progress(): number {
    const value = Number(this.getAttribute('progress'));
    if (!Number.isFinite(value)) return 0;
    return Math.min(1, Math.max(0, value));
  }

  set progress(value: number) {
    this.setAttribute('progress', String(Math.min(1, Math.max(0, value))));
  }

  get marker(): string {
    return this.getAttribute('marker') || '▲';
  }

  set marker(value: string) {
    this.setAttribute('marker', value);
  }

  get width(): number {
    const value = Number(this.getAttribute('width'));
    return Number.isFinite(value) && value > 0 ? value : 7;
  }

  set width(value: number) {
    this.setAttribute('width', String(value));
  }

  /** Progress ticks while the camera is flying. The style reports itself unloaded then, so keep painting sources that already exist. */
  private moveVehicle(): void {
    if (!this.isConnected || !this.map) return;
    const line = this.cachedLine();
    if (
      line.length < 2
      || !this.map.getSource?.(this.sourceId)
      || !this.map.getSource?.(this.trailSourceId)
      || !this.map.getSource?.(this.vehicleSourceId)
    ) {
      this.waitForStyleLoaded(() => this.sync());
      return;
    }
    this.paintLine(line);
    if (this.map.getSource?.(this.pointSourceId)) this.paintMarks(line);
    this.paintVehicle(line);
  }

  private sync(): void {
    if (!this.isConnected || !this.map || this.getAttribute('visible') === 'false') return;
    const line = this.cachedLine();
    if (line.length < 2) {
      this.removeLayers();
      return;
    }
    try {
      this.ensureLayers();
    } catch {
      this.queueSync();
      return;
    }
    this.paintLine(line);
    this.paintMarks(line);
    this.paintVehicle(line);
    this.raise();
  }

  private queueSync(): void {
    if (this.syncQueued || !this.map?.once) return;
    this.syncQueued = true;
    this.map.once('idle', () => {
      this.syncQueued = false;
      this.sync();
    });
  }

  private cachedLine(): [number, number][] {
    const raw = this.points;
    if (this.lineCache && raw === this.lineCacheKey) return this.lineCache;
    this.lineCacheKey = raw;
    this.lineCache = this.readLine();
    return this.lineCache;
  }

  private readLine(): [number, number][] {
    const raw = this.points;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.flatMap((position) => {
        if (!Array.isArray(position) || position.length < 2) return [];
        const lng = Number(position[0]);
        const lat = Number(position[1]);
        return Number.isFinite(lng) && Number.isFinite(lat) ? [[lng, lat] as [number, number]] : [];
      });
    } catch {
      return [];
    }
  }

  private ensureLayers(): void {
    const map = this.map;
    const getSource = map?.getSource?.bind(map);
    const getLayer = map?.getLayer?.bind(map);
    if (!map || !getSource || !getLayer) return;
    if (!getSource(this.sourceId)) {
      map.addSource(this.sourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }
    if (!getLayer(this.lineLayerId)) {
      map.addLayer({
        id: this.lineLayerId,
        type: 'line',
        source: this.sourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': this.color,
          'line-width': this.aheadWidth(),
          'line-opacity': 0.55,
        },
      });
    }
    if (!getSource(this.trailSourceId)) {
      map.addSource(this.trailSourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }
    if (!getLayer(this.trailLayerId)) {
      map.addLayer({
        id: this.trailLayerId,
        type: 'line',
        source: this.trailSourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': this.color,
          'line-width': this.width,
          'line-opacity': 0.95,
        },
      });
    }
    if (!getSource(this.pointSourceId)) {
      map.addSource(this.pointSourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }
    if (!getLayer(this.pointLayerId)) {
      map.addLayer({
        id: this.pointLayerId,
        type: 'circle',
        source: this.pointSourceId,
        paint: {
          'circle-color': ['get', 'fill'],
          'circle-radius': ['case', ['==', ['get', 'active'], 1], 13, 10],
          'circle-opacity': 0.95,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': this.color,
        },
      });
    }
    if (!getLayer(this.pointIconLayerId)) {
      map.addLayer({
        id: this.pointIconLayerId,
        type: 'symbol',
        source: this.pointSourceId,
        layout: {
          'icon-image': ['get', 'glyph'],
          'icon-size': ['case', ['==', ['get', 'active'], 1], 1.15, 0.9],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-anchor': 'center',
        },
        paint: {},
      });
    }
    if (!getSource(this.vehicleSourceId)) {
      map.addSource(this.vehicleSourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }
    if (!getLayer(this.vehicleLayerId)) {
      map.addLayer({
        id: this.vehicleLayerId,
        type: 'symbol',
        source: this.vehicleSourceId,
        layout: {
          'text-field': this.marker,
          'text-size': 18,
          'text-rotate': ['get', 'bearing'],
          'text-rotation-alignment': 'map',
          'text-pitch-alignment': 'map',
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': this.color,
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.5,
        },
      });
    }
  }

  private aheadWidth(): number {
    return Math.max(1.5, this.width * 0.4);
  }

  private paintLine(line: [number, number][]): void {
    const map = this.map;
    if (!map) return;
    this.writeLine(line);
    this.writeTrail(sliceAlongLine(line, this.progress));
    const paint = map.setPaintProperty?.bind(map);
    if (!paint) return;
    try {
      if (map.getLayer?.(this.lineLayerId)) {
        paint(this.lineLayerId, 'line-color', this.color);
        paint(this.lineLayerId, 'line-width', this.aheadWidth());
        paint(this.lineLayerId, 'line-opacity', 0.55);
      }
      if (map.getLayer?.(this.trailLayerId)) {
        paint(this.trailLayerId, 'line-color', this.color);
        paint(this.trailLayerId, 'line-width', this.width);
        paint(this.trailLayerId, 'line-opacity', 0.95);
      }
    } catch {
      // Style is mid-move. The line geometry is already on the sources.
    }
  }

  private writeLine(line: [number, number][]): void {
    const source = this.map?.getSource?.(this.sourceId) as { setData?: (next: unknown) => void } | undefined;
    if (!source?.setData || this.paintedLineKey === this.lineCacheKey) return;
    source.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: line },
    });
    this.paintedLineKey = this.lineCacheKey;
  }

  private writeTrail(line: [number, number][]): void {
    const source = this.map?.getSource?.(this.trailSourceId) as { setData?: (next: unknown) => void } | undefined;
    if (!source?.setData) return;
    if (line.length < 2) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }
    source.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: line },
    });
  }

  private paintMarks(line: [number, number][]): void {
    const marks = pointsAlongLine(line, ROUTE_STOP_SPACING_METERS);
    const count = marks.length;
    const active = Math.round(this.progress * Math.max(0, count - 1));
    const arrived = this.progress >= 1 && count > 0;
    const color = this.color;
    writeSource(this.map, this.pointSourceId, {
      type: 'FeatureCollection',
      features: marks.map((coordinates, index) => {
        const name = geotypeForStop(index, count).maki;
        const ink = routeStopInk(index, count, this.progress, color);
        return {
          type: 'Feature',
          properties: {
            active: index === active ? 1 : 0,
            fill: ink.fill,
            glyph: makiImageId(name, ink.icon),
          },
          geometry: { type: 'Point', coordinates },
        };
      }),
    });
    const names = marks.map((_, index) => geotypeForStop(index, count).maki);
    this.ensureMakiIcons(names, color);
    if (arrived) this.ensureMakiIcons([names[count - 1] ?? ''], '#ffffff');
    const map = this.map;
    map?.setLayoutProperty?.(this.pointIconLayerId, 'icon-image', ['get', 'glyph']);
    map?.setPaintProperty?.(this.pointLayerId, 'circle-color', ['get', 'fill']);
    map?.setPaintProperty?.(this.pointLayerId, 'circle-stroke-color', color);
  }

  private ensureMakiIcons(names: readonly string[], color: string): void {
    const map = this.map;
    if (!map?.addImage) return;
    for (const name of new Set(names)) {
      if (!name) continue;
      const id = makiImageId(name, color);
      if (this.loadedMaki.has(id)) continue;
      const url = makiDataUrl(name, color);
      if (!url) continue;
      this.loadedMaki.add(id);
      void decodeHtmlImageAndAdd(map, id, url, { pixelRatio: 128 / 15 });
    }
  }

  private paintVehicle(line: [number, number][]): void {
    if (this.progress >= 1) {
      writeSource(this.map, this.vehicleSourceId, { type: 'FeatureCollection', features: [] });
      return;
    }
    const here = pointAlongLine(line, this.progress);
    if (!here) return;
    this.bearing = headingAlongLine(line, this.progress);
    writeSource(this.map, this.vehicleSourceId, {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { bearing: this.bearing },
          geometry: { type: 'Point', coordinates: here },
        },
      ],
    });
    this.map?.setLayoutProperty?.(this.vehicleLayerId, 'text-field', this.marker);
    this.map?.setPaintProperty?.(this.vehicleLayerId, 'text-color', this.color);
  }

  private markColor(): string {
    return mixHexColors(this.color, '#111827', 0.45);
  }

  private raise(): void {
    for (const id of [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.pointIconLayerId, this.vehicleLayerId]) {
      if (this.map?.getLayer?.(id)) this.map.moveLayer?.(id);
    }
  }

  private applyVisibility(): void {
    const visibility = this.getAttribute('visible') === 'false' ? 'none' : 'visible';
    for (const id of [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.pointIconLayerId, this.vehicleLayerId]) {
      if (this.map?.getLayer?.(id)) this.map.setLayoutProperty?.(id, 'visibility', visibility);
    }
  }

  private removeLayers(): void {
    this.paintedLineKey = null;
    this.cleanupMapLayers(
      [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.pointIconLayerId, this.vehicleLayerId].filter(Boolean),
      [this.sourceId, this.trailSourceId, this.pointSourceId, this.vehicleSourceId].filter(Boolean),
    );
  }
}

if (!customElements.get('ws-route')) {
  customElements.define('ws-route', RouteElement);
}
