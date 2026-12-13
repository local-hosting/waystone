/**
 * Overture Maps PMTiles themes as ws-layer dataset mounts.
 *
 *   registerOvertureLayerDatasets({ release: '2026-11-18.0' });
 *   <ws-layer dataset="overture-buildings" fill-opacity="0.3"></ws-layer>
 *   <ws-layer dataset="overture-places" release="2026-11-18.0"></ws-layer>
 *
 * Overture prunes old releases from the public bucket, so the release is never defaulted.
 * Needs a MapLibre-based provider; Mapbox GL cannot register the `pmtiles://` protocol.
 */

import type {
  LayerDatasetContext,
  LayerDatasetHandle,
  LayerDatasetMap,
  LayerDatasetOptions,
} from '@local-hosting/waystone/core/types/layer-datasets';
import {
  ensurePmtilesProtocol,
  pmtilesSourceUrl,
  supportsPmtilesProtocol,
} from '../providers/pmtiles-protocol';
import { getUIProvider, getUIProviderByName } from '../providers/registry';
import {
  registerLayerDatasetMount,
  unregisterLayerDatasetMount,
  type LayerDatasetMountFn,
} from './registry';

export const OVERTURE_TILES_BASE_URL =
  'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles';

const OVERTURE_ATTRIBUTION = '<a href="https://overturemaps.org">© Overture Maps Foundation</a>';

export type OvertureTileTheme = 'buildings' | 'places' | 'transportation' | 'divisions' | 'addresses';

type OvertureLayerType = 'fill' | 'line' | 'circle';

/** `sourceLayer` is the Overture feature type the overture-tiles profiles write per theme. */
export const OVERTURE_THEME_LAYERS: Record<
  OvertureTileTheme,
  { sourceLayer: string; type: OvertureLayerType }
> = {
  buildings: { sourceLayer: 'building', type: 'fill' },
  places: { sourceLayer: 'place', type: 'circle' },
  transportation: { sourceLayer: 'segment', type: 'line' },
  divisions: { sourceLayer: 'division_boundary', type: 'line' },
  addresses: { sourceLayer: 'address', type: 'circle' },
};

export interface OvertureLayerDatasetsOptions {
  /** Overture release, e.g. `2026-11-18.0`; a `release` attr on ws-layer overrides it. */
  release?: string;
  /** Archive root holding `{release}/{theme}.pmtiles`; a `base-url` attr overrides it. */
  baseUrl?: string;
}

export function overtureDatasetId(theme: OvertureTileTheme): string {
  return `overture-${theme}`;
}

export function buildOvertureArchiveUrl(
  theme: OvertureTileTheme,
  release: string,
  baseUrl: string = OVERTURE_TILES_BASE_URL
): string {
  return `${baseUrl.replace(/\/+$/, '')}/${release}/${theme}.pmtiles`;
}

function opacityPaintProperty(type: OvertureLayerType): string {
  switch (type) {
    case 'fill':
      return 'fill-opacity';
    case 'line':
      return 'line-opacity';
    case 'circle':
      return 'circle-opacity';
    default: {
      const unhandled: never = type;
      throw new Error(`Unhandled Overture layer type: ${String(unhandled)}`);
    }
  }
}

function overturePaint(type: OvertureLayerType, options: LayerDatasetOptions): Record<string, unknown> {
  switch (type) {
    case 'fill':
      return {
        'fill-color': options.fillColor ?? '#a3a3a3',
        'fill-opacity': options.fillOpacity ?? 0.4,
        'fill-outline-color': options.outlineColor ?? '#737373',
      };
    case 'line':
      return {
        'line-color': options.lineColor ?? '#64748b',
        'line-width': options.lineWidth ?? 1,
        'line-opacity': options.fillOpacity ?? 0.9,
      };
    case 'circle':
      return {
        'circle-color': options.fillColor ?? '#2563eb',
        'circle-radius': 3,
        'circle-opacity': options.fillOpacity ?? 0.8,
        'circle-stroke-color': options.outlineColor ?? '#ffffff',
        'circle-stroke-width': 1,
      };
    default: {
      const unhandled: never = type;
      throw new Error(`Unhandled Overture layer type: ${String(unhandled)}`);
    }
  }
}

export function buildOvertureLayer(
  theme: OvertureTileTheme,
  ids: { sourceId: string; layerId: string },
  options: LayerDatasetOptions
): Record<string, unknown> {
  const { sourceLayer, type } = OVERTURE_THEME_LAYERS[theme];
  return {
    id: ids.layerId,
    type,
    source: ids.sourceId,
    'source-layer': sourceLayer,
    ...(options.minzoom !== undefined && { minzoom: options.minzoom }),
    paint: overturePaint(type, options),
  };
}

type MapProviderHost = HTMLElement & {
  getUIProvider?: () => { getSDK?: () => unknown };
};

function mapProviderSdk(element: HTMLElement): unknown {
  const mapElement = element.closest('ws-map') as MapProviderHost | null;
  try {
    const sdk = mapElement?.getUIProvider?.()?.getSDK?.();
    if (sdk) return sdk;
  } catch {
    // The live map element already holds the provider the registry lookup would miss.
  }

  const providerName = mapElement?.getAttribute('provider');
  const provider = (providerName && getUIProviderByName(providerName)) || getUIProvider();
  return provider.getSDK();
}

function removeOvertureLayer(map: LayerDatasetMap, sourceId: string, layerId: string): void {
  if (map.getLayer?.(layerId)) map.removeLayer?.(layerId);
  if (map.getSource?.(sourceId)) map.removeSource?.(sourceId);
}

function addOvertureLayer(
  ctx: LayerDatasetContext,
  theme: OvertureTileTheme,
  archiveUrl: string
): LayerDatasetHandle | null {
  const { map, options } = ctx;
  if (!map.addSource || !map.addLayer) return null;

  const sourceId = `ws-dataset-${ctx.dataset}`;
  const { type } = OVERTURE_THEME_LAYERS[theme];
  const layerId = `${sourceId}-${type}`;

  removeOvertureLayer(map, sourceId, layerId);
  map.addSource(sourceId, {
    type: 'vector',
    url: pmtilesSourceUrl(archiveUrl),
    attribution: OVERTURE_ATTRIBUTION,
  });
  map.addLayer(buildOvertureLayer(theme, { sourceId, layerId }, options), options.beforeLayerId);

  return {
    sourceId,
    layerId,
    cleanup: () => removeOvertureLayer(map, sourceId, layerId),
    update: (partial) => {
      if (partial.fillOpacity === undefined) return;
      map.setPaintProperty?.(layerId, opacityPaintProperty(type), partial.fillOpacity);
    },
  };
}

function createOvertureMount(
  theme: OvertureTileTheme,
  defaults: OvertureLayerDatasetsOptions
): LayerDatasetMountFn {
  return async (ctx) => {
    const release = ctx.options.attrs?.release ?? defaults.release;
    if (!release) {
      console.warn(`[ws-layer] ${ctx.dataset} needs an Overture release (e.g. release="2026-11-18.0")`);
      return null;
    }

    let sdk: unknown;
    try {
      sdk = mapProviderSdk(ctx.element);
    } catch (error) {
      console.warn(`[ws-layer] ${ctx.dataset} could not read the map provider`, error);
      return null;
    }
    if (!supportsPmtilesProtocol(sdk)) {
      console.warn(`[ws-layer] ${ctx.dataset} needs a MapLibre-based provider for pmtiles://`);
      return null;
    }
    await ensurePmtilesProtocol(sdk);

    const archiveUrl = buildOvertureArchiveUrl(
      theme,
      release,
      ctx.options.baseUrl ?? defaults.baseUrl
    );
    return addOvertureLayer(ctx, theme, archiveUrl);
  };
}

/** Register `overture-{theme}` ws-layer datasets for every Overture tile theme. */
export function registerOvertureLayerDatasets(options: OvertureLayerDatasetsOptions = {}): void {
  for (const theme of Object.keys(OVERTURE_THEME_LAYERS) as OvertureTileTheme[]) {
    registerLayerDatasetMount(overtureDatasetId(theme), createOvertureMount(theme, options));
  }
}

export function unregisterOvertureLayerDatasets(): void {
  for (const theme of Object.keys(OVERTURE_THEME_LAYERS) as OvertureTileTheme[]) {
    unregisterLayerDatasetMount(overtureDatasetId(theme));
  }
}
