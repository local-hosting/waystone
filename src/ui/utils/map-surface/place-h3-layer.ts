import {
  boundsForH3FeatureCollection,
  placesToH3FeatureCollection,
  type H3Place,
  type H3ResolutionFromZoomOptions,
} from '@local-hosting/waystone/h3';
import {
  createH3GridLayerController,
  type H3GridLayerMap,
} from './h3-grid-layer-controller';

export type PlaceH3LayerOptions = {
  sourceId?: string;
  fillLayerId?: string;
  fillColor?: string;
  fillOpacity?: number;
  resolution?: H3ResolutionFromZoomOptions;
  legacyLayerIds?: readonly string[];
};

export type PlaceH3MapElement = HTMLElement & {
  getMap?: () => unknown;
};

type PlaceH3Map = H3GridLayerMap & {
  getZoom?: () => number;
  on?: H3GridLayerMap['on'];
};

const DEFAULT_SOURCE_ID = 'place-h3';
const DEFAULT_FILL_ID = 'place-h3-fill';

const controllers = new WeakMap<HTMLElement, ReturnType<typeof createH3GridLayerController>>();
const layerOptions = new WeakMap<HTMLElement, Required<Pick<PlaceH3LayerOptions, 'sourceId' | 'fillLayerId' | 'fillColor' | 'fillOpacity'>> & PlaceH3LayerOptions>();
const zoomBound = new WeakSet<HTMLElement>();

function resolveOptions(options: PlaceH3LayerOptions = {}) {
  return {
    sourceId: options.sourceId ?? DEFAULT_SOURCE_ID,
    fillLayerId: options.fillLayerId ?? DEFAULT_FILL_ID,
    fillColor: options.fillColor ?? '#222222',
    fillOpacity: options.fillOpacity ?? 0.28,
    resolution: options.resolution,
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

export function placeH3Bounds(
  places: H3Place[],
  zoom: number,
  options?: PlaceH3LayerOptions,
): [number, number, number, number] | null {
  return boundsForH3FeatureCollection(placesToH3FeatureCollection(places, zoom, options?.resolution));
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
  const zoom = map.getZoom?.() ?? 0;
  const controller = gridController(element, options);
  const spec = layerOptions.get(element);
  controller.setData(map, placesToH3FeatureCollection(places, zoom, spec?.resolution ?? options?.resolution));
  controller.ensureLayers(map);
}

export function watchPlaceH3Cells(
  element: PlaceH3MapElement,
  places: () => H3Place[],
  options?: PlaceH3LayerOptions & { shouldPaint?: () => boolean },
): void {
  const map = gridMap(element);
  if (!map || zoomBound.has(element)) return;
  zoomBound.add(element);
  map.on?.('zoomend', () => {
    if (options?.shouldPaint && !options.shouldPaint()) return;
    paintPlaceH3Cells(element, places(), options);
  });
}
