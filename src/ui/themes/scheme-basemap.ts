import { getColorScheme, type ColorScheme } from './index';

export type BasemapLayerRole =
  | 'background'
  | 'water'
  | 'land'
  | 'landcover'
  | 'building'
  | 'road'
  | 'roadMajor'
  | 'roadCasing'
  | 'rail'
  | 'boundary'
  | 'label';

export type SchemeBasemapColors = Record<BasemapLayerRole, string> & {
  labelHalo: string;
};

type StyleLayer = {
  id?: string;
  type?: string;
  paint?: Record<string, unknown>;
};

export type SchemeBasemapMap = {
  getStyle?: () => unknown;
  getPaintProperty?: (layerId: string, name: string) => unknown;
  setPaintProperty?: (layerId: string, name: string, value: unknown) => void;
};

function styleLayers(map: SchemeBasemapMap): StyleLayer[] {
  const style = map.getStyle?.();
  if (!style || typeof style !== 'object') return [];
  const layers = (style as { layers?: StyleLayer[] }).layers;
  return Array.isArray(layers) ? layers : [];
}

const originalPaint = new WeakMap<object, Map<string, unknown>>();

function mixHex(left: string, right: string, amount: number): string {
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    return [
      Number.parseInt(clean.slice(0, 2), 16),
      Number.parseInt(clean.slice(2, 4), 16),
      Number.parseInt(clean.slice(4, 6), 16),
    ] as const;
  };
  const a = parse(left);
  const b = parse(right);
  const channel = (index: number) =>
    Math.round(a[index] + (b[index] - a[index]) * amount)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}

export function schemeBasemapColors(themeName: string): SchemeBasemapColors | null {
  const scheme = getColorScheme(themeName);
  if (!scheme) return null;
  return colorsFromScheme(scheme);
}

function colorsFromScheme(scheme: ColorScheme): SchemeBasemapColors {
  const dark = scheme.background === 'dark';
  return {
    background: scheme.canvas,
    land: mixHex(scheme.canvas, scheme.surface, dark ? 0.55 : 0.35),
    landcover: mixHex(scheme.canvas, scheme.roles.accent, dark ? 0.28 : 0.22),
    water: scheme.link,
    building: scheme.surface,
    road: dark ? mixHex(scheme.surface, scheme.roles.message, 0.55) : '#ffffff',
    roadMajor: scheme.roles.accent,
    roadCasing: scheme.canvas,
    rail: scheme.roles.meta,
    boundary: scheme.roles.box,
    label: scheme.roles.message,
    labelHalo: scheme.canvas,
  };
}

export function basemapLayerRole(layerId: string, layerType: string): BasemapLayerRole | null {
  const id = layerId.toLowerCase();
  if (layerType === 'background' || id === 'background') return 'background';
  if (id.startsWith('h3-') || id.startsWith('ws-')) return null;
  if (/water/.test(id)) return 'water';
  if (/building/.test(id)) return 'building';
  if (/park|wood|landcover|landuse|grass|forest|cemetery|glacier|ice/.test(id)) return 'landcover';
  if (/rail/.test(id)) return 'rail';
  if (/casing/.test(id)) return 'roadCasing';
  if (/major|motorway|primary|trunk/.test(id)) return 'roadMajor';
  if (/road|highway|street|bridge|tunnel|aeroway|path|pier|transit/.test(id)) return 'road';
  if (/boundary|admin/.test(id)) return 'boundary';
  if (layerType === 'symbol') return 'label';
  if (layerType === 'fill') return 'land';
  return null;
}

function paintKey(layerId: string, property: string): string {
  return `${layerId}:${property}`;
}

function rememberPaint(map: SchemeBasemapMap, layerId: string, property: string): void {
  const store = originalPaint.get(map) ?? new Map<string, unknown>();
  const key = paintKey(layerId, property);
  if (!store.has(key)) {
    const current = map.getPaintProperty?.(layerId, property);
    if (current !== undefined) store.set(key, current);
    originalPaint.set(map, store);
  }
}

function setLayerPaint(
  map: SchemeBasemapMap,
  layerId: string,
  property: string,
  value: unknown,
): void {
  rememberPaint(map, layerId, property);
  try {
    map.setPaintProperty?.(layerId, property, value);
  } catch {
    // Some provider layers omit this paint property.
  }
}

function restoreStockPaint(map: SchemeBasemapMap): void {
  const store = originalPaint.get(map);
  if (!store) return;
  for (const [key, value] of store) {
    const split = key.indexOf(':');
    map.setPaintProperty?.(key.slice(0, split), key.slice(split + 1), value);
  }
}

export function resetSchemeBasemapPaint(map: SchemeBasemapMap | null | undefined): void {
  if (map) originalPaint.delete(map);
}

/** Recolor stock basemap layers from a named scheme. Default light/dark restore the provider paint. */
export function applySchemeBasemap(map: SchemeBasemapMap | null | undefined, themeName: string): void {
  if (!map?.getStyle || !map.setPaintProperty) return;
  const colors = schemeBasemapColors(themeName);
  if (!colors) {
    restoreStockPaint(map);
    return;
  }

  for (const layer of styleLayers(map)) {
    const layerId = layer.id;
    const layerType = layer.type;
    if (!layerId || !layerType) continue;
    const role = basemapLayerRole(layerId, layerType);
    if (!role) continue;
    switch (layerType) {
      case 'background':
        setLayerPaint(map, layerId, 'background-color', colors.background);
        break;
      case 'fill':
        setLayerPaint(map, layerId, 'fill-color', colors[role]);
        break;
      case 'line':
        setLayerPaint(map, layerId, 'line-color', colors[role]);
        break;
      case 'symbol':
        setLayerPaint(map, layerId, 'text-color', colors.label);
        setLayerPaint(map, layerId, 'text-halo-color', colors.labelHalo);
        break;
      default:
        break;
    }
  }
}
