import { mapGpuCreateOptions } from '../utils/map-surface/map-gpu-budget';
import { wrapMapResize } from '../utils/map-utils';
import { pointMapLibreWorker } from './maplibre-gl-runtime';
import { getProviderConfig } from './registry';
import { presetForProvider, resolvePresetStyle } from './provider-presets';
import { BaseUIProvider } from './types';
import type {
  ControlOptions,
  MapInstance,
  MapOptions,
  MarkerOptions,
  PopupOptions,
  UIProviderConfig,
} from './types';

type MapLibreModule = {
  Map: new (options: Record<string, unknown>) => { resize?: () => void };
  NavigationControl: new (options: Record<string, unknown>) => unknown;
  ScaleControl: new (options: Record<string, unknown>) => unknown;
  FullscreenControl: new (options: Record<string, unknown>) => unknown;
  GeolocateControl: new (options: Record<string, unknown>) => unknown;
  Marker: new (options: MarkerOptions) => unknown;
  Popup: new (options: PopupOptions) => unknown;
  default?: MapLibreModule;
};

function decodeStyleTemplateBraces(value: string): string {
  return value.split('%7B').join('{').split('%7D').join('}');
}

const REF_LENGTH_IN_SHIELD_SPRITE = ['>=', ['coalesce', ['get', 'ref_length'], 7], 1];

function expressionMentionsRefLength(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(expressionMentionsRefLength);
  if (value === 'ref_length') return true;
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(expressionMentionsRefLength);
  }
  return false;
}

function keepRefLengthInShieldSprite(filter: unknown): unknown {
  if (Array.isArray(filter) && filter[0] === 'all') {
    const hasFloor = filter.some((clause) =>
      Array.isArray(clause) && clause[0] === '>=' && expressionMentionsRefLength(clause)
    );
    return hasFloor ? filter : [...filter, REF_LENGTH_IN_SHIELD_SPRITE];
  }
  if (filter == null) return ['all', REF_LENGTH_IN_SHIELD_SPRITE];
  return ['all', filter, REF_LENGTH_IN_SHIELD_SPRITE];
}

export function sanitizeMapLibreStyleObject(
  style: unknown,
): Record<string, unknown> {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return {};

  function sanitizeExpression(value: unknown): unknown {
    if (Array.isArray(value)) {
      if (
        value.length === 2 &&
        value[0] === 'get' &&
        value[1] === 'ref_length'
      ) {
        // Shield sprites start at road_1. A 0 fallback asks for a missing "road_0".
        return ['coalesce', ['get', 'ref_length'], 7];
      }
      return value.map(sanitizeExpression);
    }
    if (value && typeof value === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, nested] of Object.entries(value)) {
        result[key] = sanitizeExpression(nested);
      }
      return result;
    }
    return value;
  }

  const result = sanitizeExpression(style) as Record<string, unknown>;
  if (Array.isArray(result.layers)) {
    result.layers = result.layers.map((layer) => {
      if (!layer || typeof layer !== 'object' || Array.isArray(layer)) return layer;
      const layerRecord = layer as Record<string, unknown>;
      const layout =
        layerRecord.layout &&
        typeof layerRecord.layout === 'object' &&
        !Array.isArray(layerRecord.layout)
          ? layerRecord.layout as Record<string, unknown>
          : null;
      if (!layout) return layerRecord;
      if (expressionMentionsRefLength(layout['icon-image'])) {
        layerRecord.filter = keepRefLengthInShieldSprite(layerRecord.filter);
      }
      const sortKey = layout['symbol-sort-key'];
      if (Array.isArray(sortKey) && sortKey[0] !== 'coalesce') {
        layout['symbol-sort-key'] = ['coalesce', sortKey, 0];
      }
      return layerRecord;
    });
  }
  return result;
}

function mapLibreFromModule(mod: unknown): MapLibreModule {
  const candidate = mod as MapLibreModule;
  if (typeof candidate.Map === 'function') return candidate;
  if (candidate.default && typeof candidate.default.Map === 'function') return candidate.default;
  throw new Error('maplibre-gl did not export Map');
}

async function resolveMapLibreStyleObject(
  style: string | Record<string, unknown> | null,
  providerId: string
): Promise<string | Record<string, unknown> | null> {
  if (
    (providerId === 'open-maps' || providerId === 'openfreemap') &&
    typeof style === 'string'
  ) {
    try {
      const response = await fetch(style);
      if (!response.ok) throw new Error(`OpenFreeMap style fetch failed: ${response.status}`);
      const object = await response.json() as Record<string, unknown>;
      const base = new URL(style);
      if (typeof object.sprite === 'string') {
        object.sprite = new URL(object.sprite, base).toString();
      }
      if (typeof object.glyphs === 'string') {
        object.glyphs = decodeStyleTemplateBraces(
          new URL(object.glyphs, base).toString()
        );
      }
      return sanitizeMapLibreStyleObject(object);
    } catch {
      return {
        version: 8,
        sources: {
          waystoneRaster: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'waystone-raster',
            type: 'raster',
            source: 'waystoneRaster',
          },
        ],
      };
    }
  }
  if (providerId !== 'esri' || typeof style !== 'string') return style;
  try {
    const response = await fetch(style);
    if (!response.ok) throw new Error(`Esri style fetch failed: ${response.status}`);
    const object = await response.json() as Record<string, unknown>;
    const base = new URL(style);
    if (typeof object.sprite === 'string') {
      object.sprite = new URL(object.sprite, base).toString();
    }
    if (typeof object.glyphs === 'string') {
      object.glyphs = decodeStyleTemplateBraces(
        new URL(object.glyphs, base).toString()
      );
    }
    if (object.sources && typeof object.sources === 'object' && !Array.isArray(object.sources)) {
      for (const source of Object.values(object.sources as Record<string, unknown>)) {
        if (!source || typeof source !== 'object') continue;
        const sourceRecord = source as Record<string, unknown>;
        if (typeof sourceRecord.url === 'string') {
          const sourceUrl = new URL(sourceRecord.url, base).toString();
          if (sourceRecord.type === 'vector') {
            try {
              const tileJsonResponse = await fetch(sourceUrl);
              if (tileJsonResponse.ok) {
                const tileJson = await tileJsonResponse.json() as {
                  tiles?: string[];
                  tileSize?: number;
                };
                if (Array.isArray(tileJson.tiles) && tileJson.tiles.length > 0) {
                  sourceRecord.tiles = tileJson.tiles.map((tile) =>
                    decodeStyleTemplateBraces(
                      new URL(tile, sourceUrl).toString()
                    )
                  );
                  if (typeof tileJson.tileSize === 'number') {
                    sourceRecord.tileSize = tileJson.tileSize;
                  }
                  delete sourceRecord.url;
                }
              }
            } catch {
              // Keep the normalized URL fallback below.
              sourceRecord.url = sourceUrl;
            }
          } else {
            sourceRecord.url = sourceUrl;
          }
        }
      }
    }
    return sanitizeMapLibreStyleObject(object);
  } catch {
    return style;
  }
}

export class MapLibreStyleUIProvider extends BaseUIProvider {
  private sdkLoadPromise: Promise<MapLibreModule> | null = null;
  private maplibre: MapLibreModule | null = null;

  constructor(private readonly providerId: string) {
    super();
  }

  getName(): string {
    return this.providerId;
  }

  getCssUrl(): string | null {
    return null;
  }

  private resolvedConfig(): UIProviderConfig {
    return { ...getProviderConfig(this.providerId), ...this.config };
  }

  async initialize(config: UIProviderConfig): Promise<void> {
    this.config = { ...(this.config ?? {}), ...config };
    if (this.sdkLoadPromise) {
      await this.sdkLoadPromise;
    } else if (!this.maplibre) {
      this.sdkLoadPromise = import('maplibre-gl').then(async (mod) => {
        await pointMapLibreWorker(mod as {
          setWorkerUrl?: (url: string) => void;
          getWorkerUrl?: () => string;
        });
        const sdk = mapLibreFromModule(mod);
        this.maplibre = sdk;
        this.sdk = sdk;
        return sdk;
      });
      await this.sdkLoadPromise;
    }
  }

  private styleFor(styleName?: string): string | Record<string, unknown> | null {
    return resolvePresetStyle(this.providerId, this.resolvedConfig(), styleName);
  }

  private transformRequest(url: string, resourceType?: string) {
    const config = this.resolvedConfig();
    const preset = presetForProvider(this.providerId);
    const apiKey = config.apiKey?.trim();
    const param = config.apiKeyParam?.trim() || preset?.apiKeyParam?.trim();
    if (apiKey && param) {
      const parsed = new URL(url, 'https://waystone.invalid');
      if (!parsed.searchParams.has(param)) parsed.searchParams.set(param, apiKey);
      const absolute = parsed.origin === 'https://waystone.invalid'
        ? `${parsed.pathname}${parsed.search}${parsed.hash}`
        : parsed.toString();
      return { url: absolute, headers: {} };
    }
    if (typeof config.transformRequest === 'function') {
      return config.transformRequest(url, resourceType);
    }
    return { url, headers: {} };
  }

  async createMap(container: HTMLElement, options: MapOptions): Promise<MapInstance> {
    if (!this.maplibre) await this.initialize(this.config || {});
    if (!this.maplibre) throw new Error('MapLibre GL JS not initialized.');

    const style = await resolveMapLibreStyleObject(
      this.styleFor(options.style),
      this.providerId
    );
    if (!style) {
      throw new Error(
        `${this.providerId} requires styleUrl or provider credentials. Pass styleUrl or configure { ${this.providerId}: { apiKey } }.`
      );
    }

    const map = new this.maplibre.Map({
      container,
      style,
      center: [options.lng || 0, options.lat || 0],
      zoom: options.zoom || 2,
      ...(options.minZoom !== undefined && { minZoom: options.minZoom }),
      ...(options.maxZoom !== undefined && { maxZoom: options.maxZoom }),
      pitch: options.pitch || 0,
      maxPitch: options.maxPitch ?? 60,
      bearing: options.bearing || 0,
      interactive: options.interactive !== false,
      attributionControl: false,
      transformRequest: this.transformRequest.bind(this),
      ...mapGpuCreateOptions(),
      ...(options.extra || {}),
    });
    wrapMapResize(map);
    return map as MapInstance;
  }

  createControl(type: string, options: ControlOptions) {
    if (!this.maplibre) throw new Error('MapLibre GL JS not initialized.');
    switch (type) {
      case 'navigation':
        return new this.maplibre.NavigationControl({
          showCompass: options.showCompass !== false,
          showZoom: options.showZoom !== false,
          // Pitch visualization scales the glyph with camera tilt, so it overflows the button.
          visualizePitch: false,
        });
      case 'scale':
        return new this.maplibre.ScaleControl({ maxWidth: 100, unit: options.unit || 'metric' });
      case 'fullscreen':
        return new this.maplibre.FullscreenControl({
          container: options.container ? document.querySelector(options.container) : undefined,
        });
      case 'geolocate':
        return new this.maplibre.GeolocateControl({
          trackUserLocation: options.trackUserLocation || false,
          showAccuracyCircle: options.showAccuracyCircle !== false,
          showUserHeading: options.showUserHeading || false,
        });
      default:
        throw new Error(`Unknown control type: ${type}`);
    }
  }

  createMarker(options: MarkerOptions) {
    if (!this.maplibre) throw new Error('MapLibre GL JS not initialized.');
    return new this.maplibre.Marker(options);
  }

  createPopup(options: PopupOptions) {
    if (!this.maplibre) throw new Error('MapLibre GL JS not initialized.');
    return new this.maplibre.Popup(options);
  }

  getSDK() {
    return this.sdk;
  }

  getStyleForTheme(styleName: string): string | Record<string, unknown> | null {
    return this.styleFor(styleName);
  }

  resolveStyleForTheme(
    styleName: string
  ): Promise<string | Record<string, unknown> | null> {
    return resolveMapLibreStyleObject(this.styleFor(styleName), this.providerId);
  }
}
