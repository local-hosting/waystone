/**
 * UI Provider Types
 *
 * Types and base class for UI providers (map rendering)
 */
import type { MapCapability } from '@local-hosting/waystone/core/map-runtime';

/**
 * Base provider configuration
 */
export interface UIProviderConfig {
  apiKey?: string;
  accessToken?: string;
  apiKeyParam?: string;
  rasterTileUrl?: string;
  /** Full MapLibre style.json URL — overrides built-in theme/style names. */
  styleUrl?: string;
  /** Theme-keyed style URIs. Wins over stock theme names. */
  styleUrls?: { light?: string; dark?: string };
  /** Overture tile release, e.g. `2026-11-18.0`. */
  release?: string;
  /** Protomaps label language (`en` by default). Two-letter code used in hosted style URLs. */
  labelLanguage?: string;
  /** PMTiles archive URL. Used when the map should read a Protomaps basemap file instead of the hosted API. */
  pmtilesUrl?: string;
  /** Optional URL to load MapTiler SDK from (e.g. external script URL). Script must set window.maptilersdk. */
  sdkScriptUrl?: string;
  /** Absolute or site-root URL of the map SDK worker when the host bundles the library. */
  workerUrl?: string;
  /** MapLibre transformRequest — rewrite tile/style URLs (e.g. dev proxy for referrer-restricted keys). */
  transformRequest?: (
    url: string,
    resourceType?: string
  ) => { url: string; headers?: Record<string, string> };
  [key: string]: unknown;
}

export type UIProviderId =
  | 'maptiler'
  | 'mapbox'
  | 'protomaps'
  | 'openfreemap'
  | 'open-maps'
  | 'carto'
  | 'stadia'
  | 'esri'
  | 'here'
  | 'tomtom'
  | 'azure'
  | 'osm'
  | 'overture';

export interface MapTilerUIProviderConfig extends UIProviderConfig {
  apiKey?: string;
  styleUrl?: string;
  transformRequest?: UIProviderConfig['transformRequest'];
}

export interface MapboxUIProviderConfig extends UIProviderConfig {
  accessToken?: string;
  styleUrl?: string;
  styleUrls?: UIProviderConfig['styleUrls'];
  /** Absolute or site-root URL of Mapbox `worker.js` when the host bundles the SDK. */
  workerUrl?: string;
}

export interface ProtomapsUIProviderConfig extends UIProviderConfig {
  apiKey?: string;
  styleUrl?: string;
  pmtilesUrl?: string;
  labelLanguage?: string;
}

export interface MapLibreStyleUIProviderConfig extends UIProviderConfig {
  apiKey?: string;
  apiKeyParam?: string;
  styleUrl?: string;
  styleUrls?: UIProviderConfig['styleUrls'];
  rasterTileUrl?: string;
}

export type UIProviderConfigById = {
  maptiler: MapTilerUIProviderConfig;
  mapbox: MapboxUIProviderConfig;
  protomaps: ProtomapsUIProviderConfig;
  openfreemap: MapLibreStyleUIProviderConfig;
  'open-maps': MapLibreStyleUIProviderConfig;
  carto: MapLibreStyleUIProviderConfig;
  stadia: MapLibreStyleUIProviderConfig;
  esri: MapLibreStyleUIProviderConfig;
  here: MapLibreStyleUIProviderConfig;
  tomtom: MapLibreStyleUIProviderConfig;
  azure: MapLibreStyleUIProviderConfig;
  osm: MapLibreStyleUIProviderConfig;
  overture: MapLibreStyleUIProviderConfig;
};

/**
 * Map creation options
 */
export interface MapOptions {
  container?: HTMLElement;
  lat?: number;
  lng?: number;
  zoom?: number;
  /** Minimum zoom level (prevents zooming out too far). */
  minZoom?: number;
  /** Maximum zoom level (prevents zooming in too far). */
  maxZoom?: number;
  pitch?: number;
  maxPitch?: number;
  bearing?: number;
  style?: string;
  interactive?: boolean;
  /** When set, enable 3D terrain when zoom is at or above this level. */
  terrainMinZoom?: number;
  /** Optional raster-dem source URL for terrain (default: MapLibre demotiles). */
  terrainSourceUrl?: string;
  /** Terrain elevation exaggeration (default: 1). */
  terrainExaggeration?: number;
  extra?: Record<string, unknown>;
}

/**
 * Control options for various map controls
 */
export interface ControlOptions {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  showCompass?: boolean;
  showZoom?: boolean;
  /** Tilt the compass glyph with camera pitch (MapLibre/Mapbox NavigationControl). */
  visualizePitch?: boolean;
  unit?: 'metric' | 'imperial' | 'nautical';
  /** Fullscreen target: CSS selector string or resolved element. */
  container?: string | HTMLElement;
  trackUserLocation?: boolean;
  showAccuracyCircle?: boolean;
  showUserHeading?: boolean;
}

/**
 * Marker options
 */
export interface MarkerOptions {
  color?: string;
  draggable?: boolean;
  element?: HTMLElement;
  offset?: [number, number];
  anchor?: 'center' | 'top' | 'bottom' | 'left' | 'right';
}

/**
 * Popup options
 */
export interface PopupOptions {
  offset?: number | [number, number];
  closeButton?: boolean;
  closeOnClick?: boolean;
  closeOnMove?: boolean;
  anchor?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  maxWidth?: string;
  className?: string;
}

/**
 * Map event handler type
 */
export type MapEventHandler = (event: MapEvent) => void;

/**
 * Map event object (common properties across providers)
 */
export interface MapEvent {
  point?: { x: number; y: number };
  lngLat?: { lng: number; lat: number };
  features?: Array<{
    geometry?: { type: string; coordinates?: unknown };
    properties?: Record<string, unknown>;
  }>;
  originalEvent?: Event;
  [key: string]: unknown;
}

/**
 * Map layer paint properties
 */
export interface MapLayerPaint {
  [key: string]: unknown;
}

/**
 * Map layer definition
 */
export interface MapLayer {
  id: string;
  type: string;
  source: string | { type: string; data: unknown };
  paint?: MapLayerPaint;
  layout?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Map source definition
 */
export interface MapSource {
  type: string;
  data?: unknown;
  [key: string]: unknown;
}

/**
 * Feature returned by map.queryRenderedFeatures (Mapbox/MapLibre style)
 */
export interface MapRenderedFeature {
  geometry?: { type: string; coordinates?: unknown };
  properties?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Map instance interface - common methods across map providers
 * This provides type safety for map operations without requiring
 * provider-specific types. Uses index signature to allow provider-specific methods.
 */
export interface MapInstance {
  // Event handling - flexible signatures to match different providers
  on(event: string, handler?: MapEventHandler): void;
  on(event: string, layerId: string, handler: MapEventHandler): void;
  off(event: string, handler?: MapEventHandler): void;
  off(event: string, layerId: string, handler?: MapEventHandler): void;
  once(event: string, handler: MapEventHandler): void;

  // Source management
  addSource(id: string, source: MapSource): void;
  removeSource(id: string): void;
  getSource?(id: string): MapSource | undefined;

  // Layer management
  addLayer(layer: MapLayer, beforeId?: string): void;
  removeLayer(id: string): void;
  moveLayer?(id: string, beforeId?: string): void;
  getLayer?(id: string): MapLayer | undefined;
  setFilter?(layerId: string, filter: unknown[] | null): void;

  // Style properties
  setPaintProperty?(layerId: string, property: string, value: unknown): void;
  getPaintProperty?(layerId: string, property: string): unknown;
  setLayoutProperty?(layerId: string, property: string, value: unknown): void;

  // IControl attach (MapLibre / MapTiler)
  addControl?(control: unknown, position?: string): void;
  addMarker(marker: unknown): unknown;
  removeControl?(control: unknown): void;

  // Map controls
  setCenter?(center: [number, number]): void;
  getCenter?(): { lng: number; lat: number };
  setZoom?(zoom: number): void;
  getZoom?(): number;
  getPitch?(): number;
  setPitch?(pitch: number): void;
  getBearing?(): number;
  setBearing?(bearing: number): void;
  scrollZoom?: {
    enable: () => void;
    disable: () => void;
  };

  // Feature state (MapLibre promoteId + hover/selection)
  setFeatureState?(
    target: { source: string; id?: string | number },
    state: Record<string, unknown>
  ): void;
  removeFeatureState?(target: { source: string; id?: string | number }, key?: string): void;

  // Querying
  queryRenderedFeatures?(
    point: { x: number; y: number },
    options?: { layers?: string[] }
  ): MapRenderedFeature[];

  // Canvas access (for cursor control)
  getCanvas?(): { style: { cursor: string } };

  // Lifecycle
  loaded?(): boolean;
  remove?(): void;

  // Style management
  getStyle?(): Record<string, unknown> | null;
  isStyleLoaded?(): boolean;

  // Image management
  hasImage?(name: string): boolean;
  addImage?(name: string, image: unknown, options?: { sdf?: boolean }): void;

  // Provider-specific extensions - allow any additional properties/methods
  [key: string]: unknown;
}

/**
 * Base UI Provider - handles map rendering and UI controls
 * Only one UI provider is active at a time
 */
export abstract class BaseUIProvider {
  protected config: UIProviderConfig | null = null;
  protected sdk: any = null;

  /**
   * Get the provider name
   */
  abstract getName(): string;

  /**
   * Initialize the provider (load SDK, set config, etc.)
   */
  abstract initialize(config: UIProviderConfig): Promise<void>;

  /**
   * Create a map instance
   */
  abstract createMap(container: HTMLElement, options: MapOptions): Promise<MapInstance>;

  /**
   * Create a control by type
   */
  abstract createControl(type: string, options: ControlOptions): any;

  /**
   * Create a marker
   */
  abstract createMarker(options: MarkerOptions): any;

  /**
   * Create a popup
   */
  abstract createPopup(options: PopupOptions): any;

  /**
   * Get the raw SDK instance
   */
  abstract getSDK(): any;

  /**
   * Get CSS URL for the provider (if needed)
   */
  abstract getCssUrl(): string | null;

  /** Provider-neutral capabilities declared for the shared map runtime. */
  getCapabilities(): readonly MapCapability[] {
    return [
      'camera',
      'viewport',
      'selection',
      'layers',
      'sources',
      'markers',
      'popups',
      'terrain',
      'controls',
    ];
  }

  /**
   * Resolve a theme/style name (e.g. 'light', 'dark', 'dataviz', 'dataviz-dark')
   * to a provider-specific style URL or style object for setStyle().
   * Used for theme switching so both MapTiler and Mapbox support light/dark.
   */
  getStyleForTheme?(styleName: string): string | Record<string, unknown> | null;

  /**
   * Async variant of getStyleForTheme for providers that must fetch/rewrite style JSON
   * (e.g. MapTiler + dev proxy: inline TileJSON so workers do not hit referrer-locked hosts).
   */
  resolveStyleForTheme?(
    styleName: string
  ): Promise<string | Record<string, unknown> | null>;

  /**
   * Get helper methods (optional)
   */
  getHelpers(): any {
    return null;
  }
}
