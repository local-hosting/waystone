/**
 * Waystone Route Component
 *
 * A colored road line, distance marks, and a vehicle that follows progress.
 *
 * Usage:
 * <ws-route points="[[-122.4,37.8],[-122.3,37.7]]" color="#2563eb" progress="0.4"></ws-route>
 */

import { MapChildElement } from '../map-child-element';
import { mixHexColors } from '@local-hosting/waystone/core';
import { headingAlongLine, pointAlongLine, pointsAlongLine, sliceAlongLine } from '../../../core/utils/interpolation/index.ts';

const MARK_SPACING_METERS = 40_000;

function writeSource(map: MapChildElement['map'], sourceId: string, data: unknown): void {
  const source = map?.getSource?.(sourceId) as { setData?: (next: unknown) => void } | undefined;
  source?.setData?.(data);
}

export class RouteElement extends MapChildElement {
  static observedAttributes = ['points', 'color', 'progress', 'width', 'marker', 'visible'];

  private sourceId = '';
  private lineLayerId = '';
  private trailSourceId = '';
  private trailLayerId = '';
  private pointSourceId = '';
  private pointLayerId = '';
  private vehicleSourceId = '';
  private vehicleLayerId = '';
  private bearing = 0;
  private lineCache: [number, number][] | null = null;
  private lineCacheKey: string | null = null;
  private paintedLineKey: string | null = null;
  private syncQueued = false;

  override async connectedCallback(): Promise<void> {
    if (!this.sourceId) {
      const id = crypto.randomUUID();
      this.sourceId = `route-line-${id}`;
      this.lineLayerId = `route-line-layer-${id}`;
      this.trailSourceId = `route-trail-${id}`;
      this.trailLayerId = `route-trail-layer-${id}`;
      this.pointSourceId = `route-points-${id}`;
      this.pointLayerId = `route-points-layer-${id}`;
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
    if (!this.map) return;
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
    if (!this.map || this.getAttribute('visible') === 'false') return;
    const line = this.cachedLine();
    if (line.length < 2) {
      this.removeLayers();
      return;
    }
    const styleLoaded = typeof this.map.isStyleLoaded !== 'function' || this.map.isStyleLoaded();
    if (!styleLoaded) {
      const hasLine = Boolean(this.map.getSource?.(this.sourceId));
      const hasTrail = Boolean(this.map.getSource?.(this.trailSourceId));
      const hasVehicle = Boolean(this.map.getSource?.(this.vehicleSourceId));
      if (hasLine && hasTrail) this.paintLine(line);
      if (this.map.getSource?.(this.pointSourceId)) this.paintMarks(line);
      if (hasVehicle) this.paintVehicle(line);
      if (!hasLine || !hasTrail || !hasVehicle) this.queueSync();
      return;
    }
    this.ensureLayers();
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
          'circle-color': this.markColor(),
          'circle-radius': ['case', ['==', ['get', 'active'], 1], 7, 5],
          'circle-opacity': ['case', ['==', ['get', 'active'], 1], 0.95, 0.72],
          'circle-stroke-width': 0,
        },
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
    const marks = pointsAlongLine(line, MARK_SPACING_METERS);
    const active = Math.round(this.progress * Math.max(0, marks.length - 1));
    writeSource(this.map, this.pointSourceId, {
      type: 'FeatureCollection',
      features: marks.map((coordinates, index) => ({
        type: 'Feature',
        properties: { active: index === active ? 1 : 0 },
        geometry: { type: 'Point', coordinates },
      })),
    });
    this.map?.setPaintProperty?.(this.pointLayerId, 'circle-color', this.markColor());
  }

  private paintVehicle(line: [number, number][]): void {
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
    for (const id of [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.vehicleLayerId]) {
      if (this.map?.getLayer?.(id)) this.map.moveLayer?.(id);
    }
  }

  private applyVisibility(): void {
    const visibility = this.getAttribute('visible') === 'false' ? 'none' : 'visible';
    for (const id of [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.vehicleLayerId]) {
      if (this.map?.getLayer?.(id)) this.map.setLayoutProperty?.(id, 'visibility', visibility);
    }
  }

  private removeLayers(): void {
    this.paintedLineKey = null;
    this.cleanupMapLayers(
      [this.lineLayerId, this.trailLayerId, this.pointLayerId, this.vehicleLayerId].filter(Boolean),
      [this.sourceId, this.trailSourceId, this.pointSourceId, this.vehicleSourceId].filter(Boolean),
    );
  }
}

if (!customElements.get('ws-route')) {
  customElements.define('ws-route', RouteElement);
}
