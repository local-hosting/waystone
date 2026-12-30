import { padBounds } from '@local-hosting/waystone/core/bounds';
import {
  boundsForH3FeatureCollection,
  PLACE_H3_CELL_RESOLUTION,
  placesToH3FeatureCollection,
  type H3Place,
} from '@local-hosting/waystone/h3';
import {
  createH3GridLayerController,
  type H3GridLayerMap,
} from './h3-grid-layer-controller';
import { fitWorldBounds } from './fit-world-bounds';

export type PlaceH3LayerOptions = {
  sourceId?: string;
  fillLayerId?: string;
  fillColor?: string;
  fillOpacity?: number;
  resolution?: number;
  legacyLayerIds?: readonly string[];
};

export type PlaceH3FitOptions = PlaceH3LayerOptions & {
  duration?: number;
  padding?: number;
};

export type PlaceH3MapElement = HTMLElement & {
  getMap?: () => unknown;
};

type PlaceH3Map = H3GridLayerMap;

const DEFAULT_SOURCE_ID = 'place-h3';
const DEFAULT_FILL_ID = 'place-h3-fill';

const controllers = new WeakMap<HTMLElement, ReturnType<typeof createH3GridLayerController>>();
const layerOptions = new WeakMap<HTMLElement, Required<Pick<PlaceH3LayerOptions, 'sourceId' | 'fillLayerId' | 'fillColor' | 'fillOpacity'>> & PlaceH3LayerOptions>();

function resolveOptions(options: PlaceH3LayerOptions = {}) {
  return {
    sourceId: options.sourceId ?? DEFAULT_SOURCE_ID,
    fillLayerId: options.fillLayerId ?? DEFAULT_FILL_ID,
    fillColor: options.fillColor ?? '#222222',
    fillOpacity: options.fillOpacity ?? 0.28,
    resolution: options.resolution ?? PLACE_H3_CELL_RESOLUTION,
    legacyLayerIds: options.legacyLayerIds,
  };
}

function gridController(element: HTMLElement, options: PlaceH3LayerOptions = {}) {
  const existing = controllers.get(element);
  if (existing) return existing;
  const spec = resolveOptions(options);
  layerOptions.set(element, spec);
  const controller = createH3GridLayerController({
    sourceId: spec.sourceId,
    fillLayerId: spec.fillLayerId,
    fillLayer: {
      id: spec.fillLayerId,
      type: 'fill',
      source: spec.sourceId,
      paint: {
        'fill-color': spec.fillColor,
        'fill-opacity': spec.fillOpacity,
      },
    },
    legacyLayerIds: spec.legacyLayerIds,
  });
  controllers.set(element, controller);
  return controller;
}

function gridMap(element: PlaceH3MapElement): PlaceH3Map | null {
  return (element.getMap?.() as PlaceH3Map | null | undefined) ?? null;
}

function layerResolution(element: HTMLElement, options?: PlaceH3LayerOptions): number {
  return layerOptions.get(element)?.resolution ?? options?.resolution ?? PLACE_H3_CELL_RESOLUTION;
}

export function placeH3Bounds(
  places: H3Place[],
  options?: PlaceH3LayerOptions,
): [number, number, number, number] | null {
  return boundsForH3FeatureCollection(
    placesToH3FeatureCollection(places, options?.resolution ?? PLACE_H3_CELL_RESOLUTION),
  );
}

export function clearPlaceH3Cells(element: PlaceH3MapElement): void {
  gridController(element, layerOptions.get(element)).removeLayers(gridMap(element));
}

export function paintPlaceH3Cells(
  element: PlaceH3MapElement,
  places: H3Place[],
  options?: PlaceH3LayerOptions,
): void {
  const map = gridMap(element);
  if (!map) return;
  if (!places.length) {
    clearPlaceH3Cells(element);
    return;
  }
  const controller = gridController(element, options);
  controller.setData(map, placesToH3FeatureCollection(places, layerResolution(element, options)));
  controller.ensureLayers(map);
}

/** Frame the map on the H3 cells for these places, including a single city. */
export function fitPlaceH3Cells(
  element: PlaceH3MapElement,
  places: H3Place[],
  options?: PlaceH3FitOptions,
): void {
  if (!places.length) return;
  const bounds = placeH3Bounds(places, {
    ...options,
    resolution: layerResolution(element, options),
  });
  if (!bounds) return;
  fitWorldBounds(element, padBounds(bounds), {
    duration: options?.duration ?? 0,
    padding: options?.padding ?? 28,
  });
}
