import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { boundsFromGeoJson } from '@local-hosting/waystone/core/bounds';
import {
  createLazyChoroplethController,
} from '../choropleth/lazy-choropleth-controller';
import {
  updateChoroplethFillLayerData,
  type ChoroplethFillLayerMap,
} from '../choropleth/choropleth-fill-layer';

export type CountryOutlineFeature = Feature<Polygon | MultiPolygon, {
  id?: string;
  kind?: string;
  country?: string;
  name?: string;
}>;

export type CountryOutlineCollection = FeatureCollection<
  Polygon | MultiPolygon,
  CountryOutlineFeature['properties']
>;

export type CountryOutlineMap = ChoroplethFillLayerMap & {
  getStyle?: () => { layers?: Array<{ id: string }> } | null;
};

export type CountryOutlineElement = HTMLElement & {
  getMap?: () => unknown;
  whenStyleReady?: (timeout?: number) => Promise<void>;
};

export type PaintCountryOutlinesOptions = {
  url: string;
  sourceId?: string;
  fillLayerId?: string;
  fillColor?: string;
  fillOpacity?: number;
};

const DEFAULT_SOURCE_ID = 'country-outlines';
const DEFAULT_FILL_ID = 'country-outlines-fill';

const collections = new Map<string, Promise<CountryOutlineCollection>>();
const painted = new WeakMap<CountryOutlineMap, Map<string, CountryOutlineFeature>>();
const pendingData = new WeakMap<HTMLElement, CountryOutlineCollection>();
const controllers = new WeakMap<HTMLElement, ReturnType<typeof createLazyChoroplethController>>();
const specs = new WeakMap<HTMLElement, Required<Pick<PaintCountryOutlinesOptions, 'sourceId' | 'fillLayerId' | 'fillColor' | 'fillOpacity'>>>();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveSpec(options: PaintCountryOutlinesOptions) {
  return {
    sourceId: options.sourceId ?? DEFAULT_SOURCE_ID,
    fillLayerId: options.fillLayerId ?? DEFAULT_FILL_ID,
    fillColor: options.fillColor ?? '#222222',
    fillOpacity: options.fillOpacity ?? 0.22,
  };
}

/** Fetch and cache a country FeatureCollection from `url`. */
export function loadCountryBoundaries(url: string): Promise<CountryOutlineCollection> {
  const cached = collections.get(url);
  if (cached) return cached;
  const pending = fetch(url).then(async (response) => {
    if (!response.ok) throw new Error(`Unable to load country outlines (${response.status})`);
    const data = await response.json() as CountryOutlineCollection;
    if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Unable to load country outlines: invalid geographic data');
    }
    return data;
  });
  collections.set(url, pending);
  return pending;
}

export function countryCodesFromElement(element: HTMLElement): string[] {
  return (element.dataset.countryCodes ?? '')
    .split(',')
    .map((code) => code.trim().toLowerCase())
    .filter(Boolean);
}

export function boundsForCountryFeatures(features: CountryOutlineFeature[]) {
  return boundsFromGeoJson(features);
}

function firstOverlayLayerId(map: CountryOutlineMap, fillLayerId: string): string | undefined {
  const layers = map.getStyle?.()?.layers ?? [];
  return layers.find((layer) => /places|point-layer|country-outlines/.test(layer.id) && layer.id !== fillLayerId)?.id;
}

function countryController(element: CountryOutlineElement, spec: ReturnType<typeof resolveSpec>) {
  const existing = controllers.get(element);
  if (existing) return existing;
  const controller = createLazyChoroplethController({
    spec: {
      sourceId: spec.sourceId,
      fillLayerId: spec.fillLayerId,
      fillColor: spec.fillColor,
      fillOpacity: spec.fillOpacity,
    },
    loadGeoJson: async () => pendingData.get(element) ?? null,
    resolveInsertBefore: (map) => firstOverlayLayerId(map as CountryOutlineMap, spec.fillLayerId),
  });
  controllers.set(element, controller);
  specs.set(element, spec);
  return controller;
}

async function mountCountryFill(
  element: CountryOutlineElement,
  data: CountryOutlineCollection,
  spec: ReturnType<typeof resolveSpec>,
): Promise<void> {
  pendingData.set(element, data);
  const controller = countryController(element, spec);
  for (let attempt = 0; attempt < 40; attempt++) {
    const map = element.getMap?.() as CountryOutlineMap | null | undefined;
    if (!map) {
      await delay(100);
      continue;
    }
    if (element.whenStyleReady) {
      try {
        await element.whenStyleReady(1500);
      } catch {
        // Mapbox can keep isStyleLoaded false while the canvas is already drawing.
      }
    }
    try {
      await controller.ensureLoaded(map, true);
      if (map.getLayer?.(spec.fillLayerId) && map.getSource?.(spec.sourceId)) {
        updateChoroplethFillLayerData(map, { sourceId: spec.sourceId }, data);
        return;
      }
    } catch {
      controller.cleanup(map);
    }
    await delay(100);
  }
  throw new Error('Country overlay layer could not be mounted');
}

export function clearCountryOutlines(element: CountryOutlineElement): void {
  const map = element.getMap?.() as CountryOutlineMap | null | undefined;
  if (!map) return;
  controllers.get(element)?.cleanup(map);
  painted.delete(map);
  pendingData.delete(element);
}

export async function paintCountryOutlines(
  element: CountryOutlineElement,
  codes: string[],
  options: PaintCountryOutlinesOptions,
): Promise<CountryOutlineFeature[]> {
  if (!codes.length) {
    clearCountryOutlines(element);
    return [];
  }
  const spec = resolveSpec(options);
  const collection = await loadCountryBoundaries(options.url);
  const byCode = new Map(
    collection.features
      .filter((feature) => feature.properties?.kind === 'country' && feature.properties.country)
      .map((feature) => [String(feature.properties.country).toLowerCase(), feature]),
  );
  const features = codes.map((code) => {
    const feature = byCode.get(code.toLowerCase());
    if (!feature) throw new Error(`Missing country outline for ${code}`);
    return feature;
  });
  const data: CountryOutlineCollection = { type: 'FeatureCollection', features };
  await mountCountryFill(element, data, spec);
  const map = element.getMap?.() as CountryOutlineMap | null | undefined;
  if (map) painted.set(map, new Map(features.map((feature) => [String(feature.properties.country).toLowerCase(), feature])));
  return features;
}

export function countryFeature(map: unknown, code: string): CountryOutlineFeature | undefined {
  if (!map || typeof map !== 'object') return undefined;
  return painted.get(map as CountryOutlineMap)?.get(code.toLowerCase());
}
