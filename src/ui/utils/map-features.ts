import type { MapInstance } from '../providers/types';

export type WaystoneMapFeature =
  | 'terrain'
  | 'hillshade'
  | 'buildings3d'
  | 'mapboxDepthLayers';

export type WaystoneMapFeatureContext = {
  getAttribute(name: string): string | null;
};

export type WaystoneMapFeatures = Record<WaystoneMapFeature, boolean>;

function mapElementFor(
  map: MapInstance,
  context?: WaystoneMapFeatureContext | null,
): WaystoneMapFeatureContext | null {
  if (context) return context;
  try {
    const getContainer = map.getContainer as (() => HTMLElement | undefined) | undefined;
    const container = getContainer?.call(map);
    return container?.closest?.('ws-map') ?? null;
  } catch {
    return null;
  }
}

function providerFor(
  map: MapInstance,
  context?: WaystoneMapFeatureContext | null,
): string | null {
  return mapElementFor(map, context)?.getAttribute('provider')?.trim().toLowerCase() ?? null;
}

function styleFor(map: MapInstance): {
  sources?: Record<string, { type?: string } | undefined>;
} | null {
  try {
    return (map.getStyle?.() ?? null) as {
      sources?: Record<string, { type?: string } | undefined>;
    } | null;
  } catch {
    return null;
  }
}

function hasRasterDemSource(map: MapInstance): boolean {
  return Object.values(styleFor(map)?.sources ?? {}).some(
    (source) => source?.type === 'raster-dem',
  );
}

function supportsMapboxDepthLayers(
  map: MapInstance,
  context?: WaystoneMapFeatureContext | null,
): boolean {
  const provider = providerFor(map, context);
  if (provider) return provider === 'mapbox';

  try {
    const getContainer = map.getContainer as (() => HTMLElement | undefined) | undefined;
    const container = getContainer?.call(map);
    const canvas = map.getCanvas?.() as HTMLElement | undefined;
    const className = `${canvas?.className ?? ''} ${container?.className ?? ''}`;
    if (className.includes('maplibregl-')) return false;
    if (className.includes('mapboxgl-')) return true;
  } catch {
    // Provider-neutral mocks retain the existing Mapbox extension behavior.
  }
  return true;
}

/** Resolve feature availability from the active provider, configuration, and loaded style. */
export function resolveWaystoneMapFeatures(
  map: MapInstance,
  context: WaystoneMapFeatureContext | null = mapElementFor(map),
): WaystoneMapFeatures {
  const provider = providerFor(map, context);
  const apiKey = context?.getAttribute('api-key')?.trim() || null;
  const explicitTerrainUrl = context?.getAttribute('terrain-source-url')?.trim() || null;
  const canSetTerrain = typeof map.setTerrain === 'function';
  const terrain =
    canSetTerrain &&
    (hasRasterDemSource(map) ||
      Boolean(explicitTerrainUrl) ||
      (provider === 'maptiler' && Boolean(apiKey)));

  const sources = styleFor(map)?.sources ?? {};
  const buildings3d =
    typeof map.addLayer === 'function' &&
    Object.entries(sources).some(
      ([sourceId, source]) =>
        source?.type === 'vector' &&
        (sourceId.includes('building') ||
          sourceId === 'openmaptiles' ||
          sourceId === 'maptiler_planet' ||
          sourceId === 'composite' ||
          sourceId.includes('maptiler')),
    );

  return {
    terrain,
    hillshade: provider === 'maptiler' && Boolean(apiKey),
    buildings3d,
    mapboxDepthLayers: supportsMapboxDepthLayers(map, context),
  };
}

export function waystoneMapSupports(
  map: MapInstance,
  feature: WaystoneMapFeature,
  context?: WaystoneMapFeatureContext | null,
): boolean {
  return resolveWaystoneMapFeatures(map, context ?? mapElementFor(map))[feature];
}
