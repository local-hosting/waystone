/**
 * Waystone H3 Component
 *
 * Displays H3 hexagon cells on the map
 *
 * Usage:
 * <ws-h3 lat="40.7128" lng="-74.0060" resolution="8"></ws-h3>
 * <ws-h3 h3-index="8828308281fffff"></ws-h3>
 * <ws-h3 lat="40.7128" lng="-74.0060" ring-k="2"></ws-h3>
 */

import { MapChildElement } from '../map-child-element';
import {
  coordinatesToH3,
  h3DiskToFeatureCollection,
  h3GetResolution,
  h3OutsideMaskFeatureCollection,
} from '@local-hosting/waystone/h3/map-ui';
import { getCSSVariable } from '../../utils/theme';
import { waitForMapStyleReady } from './map/lifecycle/map-freeze';

/** Light fill when hovering a cell whose base opacity is 0 (outline-only grids). */
const H3_HOVER_FILL_OPACITY = 0.05;

function h3HoverFillOpacity(baseOpacity: number): number {
  return baseOpacity <= 0
    ? H3_HOVER_FILL_OPACITY
    : Math.min(baseOpacity + 0.18, 0.55);
}

export interface H3Options {
  lat?: number;
  lng?: number;
  h3Index?: string;
  resolution?: number;
  color?: string;
  opacity?: number;
  strokeColor?: string;
  strokeWidth?: number;
  ringK?: number;
  ringOpacity?: number;
  maskOutside?: boolean;
  maskColor?: string;
  maskOpacity?: number;
}

export class H3Element extends MapChildElement {
  static observedAttributes = [
    'lat',
    'lng',
    'h3-index',
    'resolution',
    'color',
    'opacity',
    'stroke-color',
    'stroke-width',
    'ring-k',
    'ring-opacity',
    'mask-outside',
    'mask-color',
    'mask-opacity',
    'visible',
    'interactive',
  ];

  private sourceId: string | null = null;
  private lineLayerId: string | null = null;
  private fillLayerId: string | null = null;
  private currentH3Index: string | null = null;
  private currentRingK: number | null = null;
  private interactiveBound = false;
  private maskSourceId: string | null = null;
  private maskLayerId: string | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected override async onMapReady(): Promise<void> {
    await super.onMapReady();
    if (!this.map) return;
    this.scheduleRenderH3();
  }

  /** Re-add H3 layers after map style change (e.g. theme toggle). */
  protected override onStyleLoad(): void {
    if (!this.map) return;
    this.scheduleRenderH3();
  }

  private ensureLayerIds(): void {
    if (this.sourceId) return;
    this.sourceId = `h3-cell-${crypto.randomUUID()}`;
    this.lineLayerId = `h3-cell-line-${crypto.randomUUID()}`;
    this.fillLayerId = `h3-cell-fill-${crypto.randomUUID()}`;
    this.maskSourceId = `h3-mask-${crypto.randomUUID()}`;
    this.maskLayerId = `h3-mask-fill-${crypto.randomUUID()}`;
  }

  override async connectedCallback() {
    // Generate layer ids before super — BaseElement.connectedCallback sets isInitialized.
    this.ensureLayerIds();

    await super.connectedCallback();

    if (!this.map) return;
    if (this.isMapStyleReady()) {
      this.scheduleRenderH3();
      return;
    }
    await this.waitForMapStyleReady();
    this.scheduleRenderH3();
  }

  private styleReadyWait: Promise<boolean> | null = null;
  private renderH3Frame = 0;
  private renderH3Generation = 0;

  private scheduleRenderH3(): void {
    this.renderH3Generation += 1;
    if (this.renderH3Frame) return;
    this.renderH3Frame = requestAnimationFrame(() => {
      this.renderH3Frame = 0;
      void this.renderH3();
    });
  }

  /** Drop and re-add H3 layers (e.g. after orphan layer prune on shell resume). */
  public refreshScopeLayers(): void {
    this.currentH3Index = null;
    this.currentRingK = null;
    this.scheduleRenderH3();
  }

  private buildOutsideMask(h3Index: string, ringK: number) {
    if (this.getAttribute('mask-outside') !== 'true') return null;
    return h3OutsideMaskFeatureCollection(h3Index, ringK);
  }

  private async renderH3(): Promise<void> {
    if (!this.map || !this.visible) return;
    const generationAtStart = this.renderH3Generation;

    if (!this.isMapStyleReady()) {
      // Adding the outer mask can leave isStyleLoaded() false while its source loads.
      // The inner cell only needs the style itself, not every sibling source.
      const map = this.map;
      if (!this.styleReadyWait) {
        this.styleReadyWait = waitForMapStyleReady(map, 2000).finally(() => {
          this.styleReadyWait = null;
        });
      }
      const ready = await this.styleReadyWait;
      if (!ready || this.map !== map || !this.visible) return;
      if (generationAtStart !== this.renderH3Generation) return;
    }

    // Determine H3 index
    let h3Index: string | null = null;

    const explicitH3 = this.getAttribute('h3-index');
    if (explicitH3) {
      h3Index = explicitH3;
    } else {
      const lat = parseFloat(this.getAttribute('lat') || '');
      const lng = parseFloat(this.getAttribute('lng') || '');
      const resolution = this.resolution;

      if (!isNaN(lat) && !isNaN(lng)) {
        try {
          h3Index = coordinatesToH3(resolution)([lat, lng]);
        } catch (error) {
          console.warn('[ws-h3] Failed to create H3 index from coordinates:', error);
          return;
        }
      }
    }

    if (!h3Index) {
      console.warn('[ws-h3] No valid coordinates or H3 index provided');
      return;
    }

    const ringK = this.ringK;

    const layerExists =
      this.sourceId &&
      this.map.getSource?.(this.sourceId) &&
      (!this.fillLayerId || this.map.getLayer?.(this.fillLayerId));

    if (
      h3Index === this.currentH3Index &&
      ringK === this.currentRingK &&
      layerExists
    ) {
      return;
    }

    const resolution = explicitH3 ? h3GetResolution(h3Index) : this.resolution;
    const geojson = h3DiskToFeatureCollection(h3Index, ringK, {
      properties: { resolution },
    });

    if (geojson.features.length === 0) {
      console.warn('[ws-h3] to feature collection returned no features');
      return;
    }

    const existingSource =
      this.sourceId != null ? this.map.getSource?.(this.sourceId) : undefined;
    const setData = existingSource &&
      typeof (existingSource as { setData?: (data: typeof geojson) => void }).setData ===
        'function'
      ? (existingSource as unknown as { setData: (data: typeof geojson) => void }).setData.bind(
          existingSource,
        )
      : null;
    const fillLayerReady =
      Boolean(this.fillLayerId) && Boolean(this.map.getLayer?.(this.fillLayerId!));

    if (
      setData &&
      fillLayerReady &&
      (h3Index !== this.currentH3Index || ringK !== this.currentRingK)
    ) {
      if (generationAtStart !== this.renderH3Generation) return;
      setData(geojson);
      const mask = this.buildOutsideMask(h3Index, ringK);
      if (mask && this.maskSourceId) {
        const maskSource = this.map?.getSource?.(this.maskSourceId) as
          | { setData?: (data: typeof mask) => void }
          | undefined;
        maskSource?.setData?.(mask);
      }
      this.currentH3Index = h3Index;
      this.currentRingK = ringK;
      return;
    }

    if (generationAtStart !== this.renderH3Generation) return;
    this.removeH3();
    this.addH3Layers(h3Index, ringK, geojson);
  }

  private addH3Layers(
    h3Index: string,
    ringK: number,
    geojson: ReturnType<typeof h3DiskToFeatureCollection>,
  ): void {
    if (!this.map || !this.sourceId) return;

    try {
      const mask = this.buildOutsideMask(h3Index, ringK);
      if (mask && this.maskSourceId && this.maskLayerId) {
        if (!this.map.getSource?.(this.maskSourceId)) {
          this.map.addSource(this.maskSourceId, {
            type: 'geojson',
            data: mask,
          });
        } else {
          const source = this.map.getSource?.(this.maskSourceId) as
            | { setData?: (data: typeof mask) => void }
            | undefined;
          source?.setData?.(mask);
        }
        if (!this.map.getLayer?.(this.maskLayerId)) {
          this.map.addLayer({
            id: this.maskLayerId,
            type: 'fill',
            source: this.maskSourceId,
            paint: {
              'fill-color': this.getAttribute('mask-color') || '#09090b',
              'fill-opacity': parseFloat(this.getAttribute('mask-opacity') || '0.18') || 0.18,
              // Hole edges: antialias + default outline make a jagged dark fringe.
              'fill-antialias': false,
              'fill-outline-color': 'transparent',
            },
          });
        }
      }
      this.map.addSource(this.sourceId, {
        type: 'geojson',
        data: geojson,
      });

      if (this.fillLayerId) {
        this.map.addLayer({
          id: this.fillLayerId,
          type: 'fill',
          source: this.sourceId,
          paint: {
            'fill-color': this.color,
            'fill-opacity': this.fillOpacityPaint(),
            // Default outline matches fill-color; keep edges stroke-only when stroke-width > 0.
            'fill-outline-color': 'transparent',
          },
        });
      }

      if (this.lineLayerId && this.strokeWidth > 0) {
        this.map.addLayer({
          id: this.lineLayerId,
          type: 'line',
          source: this.sourceId,
          paint: {
            'line-color': this.strokeColor,
            'line-width': this.strokeWidth,
          },
        });
      }

      if (this.interactive && this.fillLayerId) {
        this.bindFillInteractivity(this.fillLayerId);
      }

      this.currentH3Index = h3Index;
      this.currentRingK = ringK;

      this.dispatchEvent(
        new CustomEvent('h3-created', {
          detail: { h3Index: h3Index, element: this },
          bubbles: true,
        })
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (/style is not done loading/i.test(message)) {
        // A style replacement raced this render. onStyleLoad schedules the next one.
        return;
      }
      console.warn('[ws-h3] Failed to add H3 layers:', error);
    }
  }

  private fillOpacityPaint(): number | unknown[] {
    const ringK = this.ringK;
    return ringK > 0
      ? ([
          'case',
          ['boolean', ['get', 'isCenter'], false],
          this.opacity,
          this.ringOpacity,
        ] as unknown[])
      : this.opacity;
  }

  private bindFillInteractivity(layerId: string): void {
    if (!this.map || this.interactiveBound) return;
    this.interactiveBound = true;
    this.setupLayerInteractivity(layerId, 'h3');

    const baseFillOpacity = this.fillOpacityPaint();
    const hoverFillOpacity =
      this.ringK > 0
        ? h3HoverFillOpacity(Math.max(this.opacity, this.ringOpacity))
        : h3HoverFillOpacity(this.opacity);

    this.map.on('mouseenter', layerId, () => {
      if (this.fillLayerId) {
        this.map?.setPaintProperty?.(this.fillLayerId, 'fill-opacity', hoverFillOpacity);
      }
    });
    this.map.on('mouseleave', layerId, () => {
      if (this.fillLayerId) {
        this.map?.setPaintProperty?.(this.fillLayerId, 'fill-opacity', baseFillOpacity);
      }
    });
  }

  private unbindFillInteractivity(layerId: string | null): void {
    if (!this.map || !layerId || !this.interactiveBound) return;
    this.removeLayerInteractivity(layerId);
    this.interactiveBound = false;
  }

  private removeH3(): void {
    if (!this.map) return;

    this.unbindFillInteractivity(this.fillLayerId);

    this.cleanupMapLayers(
      [this.lineLayerId, this.fillLayerId, this.maskLayerId].filter(Boolean) as string[],
      [this.sourceId, this.maskSourceId].filter(Boolean) as string[]
    );

    this.currentH3Index = null;
    this.currentRingK = null;
  }

  protected override onMapUnload(): void {
    this.removeH3();
    super.onMapUnload();
  }

  override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    if (oldValue !== newValue) {
      if (name === 'visible') {
        this.toggleVisibility();
      } else if (name === 'interactive') {
        this.removeH3();
        this.scheduleRenderH3();
      } else {
        this.scheduleRenderH3();
      }
    }
  }

  private toggleVisibility(): void {
    if (!this.map) return;

    const visibility = this.visible ? 'visible' : 'none';

    if (this.fillLayerId && this.map?.getLayer?.(this.fillLayerId)) {
      this.map?.setLayoutProperty?.(this.fillLayerId, 'visibility', visibility);
    }

    if (this.lineLayerId && this.map?.getLayer?.(this.lineLayerId)) {
      this.map?.setLayoutProperty?.(this.lineLayerId, 'visibility', visibility);
    }

    if (this.maskLayerId && this.map?.getLayer?.(this.maskLayerId)) {
      this.map?.setLayoutProperty?.(this.maskLayerId, 'visibility', visibility);
    }
  }

  override disconnectedCallback(): void {
    this.renderH3Generation += 1;
    if (this.renderH3Frame) {
      cancelAnimationFrame(this.renderH3Frame);
      this.renderH3Frame = 0;
    }
    this.removeH3();
    super.disconnectedCallback();
  }

  // Getters
  get resolution(): number {
    return parseInt(this.getAttribute('resolution') || '8') || 8;
  }

  get color(): string {
    return this.getAttribute('color') || getCSSVariable(this.mapElement, '--ws-h3-color', '');
  }

  get opacity(): number {
    const attr = this.getAttribute('opacity');
    if (attr != null && attr !== '') {
      const parsed = parseFloat(attr);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0.3;
  }

  get strokeColor(): string {
    return (
      this.getAttribute('stroke-color') ||
      getCSSVariable(this.mapElement, '--ws-h3-stroke-color', '')
    );
  }

  get strokeWidth(): number {
    const attr = this.getAttribute('stroke-width');
    if (attr != null && attr !== '') {
      const parsed = parseFloat(attr);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 2;
  }

  get ringK(): number {
    const parsed = parseInt(this.getAttribute('ring-k') || '0', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  get ringOpacity(): number {
    const attr = this.getAttribute('ring-opacity');
    if (attr != null && attr !== '') {
      const parsed = parseFloat(attr);
      if (Number.isFinite(parsed)) return parsed;
    }
    return this.opacity;
  }

  get visible(): boolean {
    return this.getAttribute('visible') !== 'false';
  }

  get interactive(): boolean {
    return this.getAttribute('interactive') === 'true';
  }

  // Public API
  setH3Index(h3Index: string): void {
    this.setAttribute('h3-index', h3Index);
  }

  setCoordinates(lat: number, lng: number, resolution?: number): void {
    this.setAttribute('lat', lat.toString());
    this.setAttribute('lng', lng.toString());
    if (resolution !== undefined) {
      this.setAttribute('resolution', resolution.toString());
    }
  }

  getH3Index(): string | null {
    return this.currentH3Index;
  }

  show(): void {
    this.setAttribute('visible', 'true');
  }

  hide(): void {
    this.setAttribute('visible', 'false');
  }
}

// Register the custom element
if (!customElements.get('ws-h3')) {
  customElements.define('ws-h3', H3Element);
}
