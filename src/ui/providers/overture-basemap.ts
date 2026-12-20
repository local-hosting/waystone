/**
 * Overture basemap style composed from the public per-theme PMTiles archives.
 *
 * Overture publishes inspection tiles, not a hosted style URL, so this provider
 * builds a MapLibre style for light and dark. The release is pinned because
 * Overture drops older tile releases from the public bucket.
 */

import { pmtilesSourceUrl } from './pmtiles-protocol';

export const OVERTURE_BASEMAP_RELEASE = '2026-11-18.0';

export const OVERTURE_TILES_BASE_URL =
  'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles';

const OVERTURE_ATTRIBUTION =
  '<a href="https://overturemaps.org">© Overture Maps Foundation</a>';

const GLYPHS_URL = 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf';
const LABEL_FONT = ['Noto Sans Regular'];

export type OvertureBasemapTheme = 'light' | 'dark';

export interface OvertureBasemapStyleOptions {
  theme?: OvertureBasemapTheme;
  release?: string;
  baseUrl?: string;
}

type BasemapPalette = {
  background: string;
  land: string;
  landCover: string;
  landUse: string;
  water: string;
  building: string;
  buildingOutline: string;
  road: string;
  roadMajor: string;
  roadCasing: string;
  rail: string;
  boundary: string;
  label: string;
  labelHalo: string;
  place: string;
};

const LIGHT_PALETTE: BasemapPalette = {
  background: '#e7e2d8',
  land: '#f3efe6',
  landCover: '#d5e0c8',
  landUse: '#e7e1d6',
  water: '#9ec9e4',
  building: '#d8d2c8',
  buildingOutline: '#b7b0a6',
  road: '#ffffff',
  roadMajor: '#e2b15c',
  roadCasing: '#d5cfc4',
  rail: '#8d877f',
  boundary: '#8a847c',
  label: '#3d3832',
  labelHalo: '#f7f4ee',
  place: '#3d5a80',
};

const DARK_PALETTE: BasemapPalette = {
  background: '#101218',
  land: '#1c2129',
  landCover: '#1e2a22',
  landUse: '#252b34',
  water: '#4a90b8',
  building: '#4a5260',
  buildingOutline: '#6b7382',
  road: '#a7b0bd',
  roadMajor: '#f0c56e',
  roadCasing: '#2a303a',
  rail: '#8b93a1',
  boundary: '#b0b7c3',
  label: '#f4f0e8',
  labelHalo: '#0b0d12',
  place: '#9ec4ea',
};

function paletteFor(theme: OvertureBasemapTheme): BasemapPalette {
  switch (theme) {
    case 'light':
      return LIGHT_PALETTE;
    case 'dark':
      return DARK_PALETTE;
    default: {
      const unhandled: never = theme;
      throw new Error(`Unhandled Overture basemap theme: ${String(unhandled)}`);
    }
  }
}

function archiveUrl(theme: string, release: string, baseUrl: string): string {
  return pmtilesSourceUrl(`${baseUrl.replace(/\/+$/, '')}/${release}/${theme}.pmtiles`);
}

function vectorSource(theme: string, release: string, baseUrl: string): Record<string, unknown> {
  return {
    type: 'vector',
    url: archiveUrl(theme, release, baseUrl),
    attribution: OVERTURE_ATTRIBUTION,
  };
}

function fillLayer(
  id: string,
  source: string,
  sourceLayer: string,
  color: string,
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    id,
    type: 'fill',
    source,
    'source-layer': sourceLayer,
    paint: { 'fill-color': color, 'fill-opacity': 1 },
    ...extra,
  };
}

function lineLayer(
  id: string,
  source: string,
  sourceLayer: string,
  paint: Record<string, unknown>,
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    id,
    type: 'line',
    source,
    'source-layer': sourceLayer,
    paint,
    ...extra,
  };
}

function labelLayer(
  id: string,
  source: string,
  sourceLayer: string,
  palette: BasemapPalette,
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    id,
    type: 'symbol',
    source,
    'source-layer': sourceLayer,
    layout: {
      'text-field': ['coalesce', ['get', '@name'], ''],
      'text-font': LABEL_FONT,
      'text-size': 12,
      'text-max-width': 8,
    },
    paint: {
      'text-color': palette.label,
      'text-halo-color': palette.labelHalo,
      'text-halo-width': 1.2,
    },
    ...extra,
  };
}

function roadWidth(major: boolean): unknown {
  return major
    ? ['interpolate', ['linear'], ['zoom'], 4, 0.6, 10, 2.2, 14, 6]
    : ['interpolate', ['linear'], ['zoom'], 10, 0.4, 14, 2.4];
}

function basemapLayers(palette: BasemapPalette): Record<string, unknown>[] {
  return [
    { id: 'overture-background', type: 'background', paint: { 'background-color': palette.background } },
    fillLayer('overture-land', 'overture-base', 'land', palette.land),
    fillLayer('overture-land-cover', 'overture-base', 'land_cover', palette.landCover, {
      paint: { 'fill-color': palette.landCover, 'fill-opacity': 0.7 },
    }),
    fillLayer('overture-land-use', 'overture-base', 'land_use', palette.landUse, { minzoom: 8 }),
    fillLayer('overture-water', 'overture-base', 'water', palette.water),
    fillLayer('overture-bathymetry', 'overture-base', 'bathymetry', palette.water, {
      paint: { 'fill-color': palette.water, 'fill-opacity': 0.35 },
    }),
    fillLayer('overture-buildings', 'overture-buildings', 'building', palette.building, {
      minzoom: 12,
      paint: {
        'fill-color': palette.building,
        'fill-outline-color': palette.buildingOutline,
        'fill-opacity': 0.9,
      },
    }),
    lineLayer(
      'overture-roads-casing',
      'overture-transportation',
      'segment',
      { 'line-color': palette.roadCasing, 'line-width': roadWidth(false) },
      { minzoom: 10, filter: ['!=', ['get', 'class'], 'rail'] }
    ),
    lineLayer(
      'overture-roads',
      'overture-transportation',
      'segment',
      { 'line-color': palette.road, 'line-width': roadWidth(false) },
      {
        minzoom: 8,
        filter: [
          'all',
          ['!=', ['get', 'class'], 'rail'],
          ['!', ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]]],
        ],
      }
    ),
    lineLayer(
      'overture-roads-major',
      'overture-transportation',
      'segment',
      { 'line-color': palette.roadMajor, 'line-width': roadWidth(true) },
      { filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]] }
    ),
    lineLayer(
      'overture-rail',
      'overture-transportation',
      'segment',
      { 'line-color': palette.rail, 'line-width': 1, 'line-dasharray': [2, 2] },
      { minzoom: 9, filter: ['==', ['get', 'class'], 'rail'] }
    ),
    lineLayer(
      'overture-boundaries',
      'overture-divisions',
      'division_boundary',
      { 'line-color': palette.boundary, 'line-width': 1, 'line-dasharray': [3, 2] }
    ),
    labelLayer('overture-water-labels', 'overture-base', 'water', palette, { minzoom: 8 }),
    labelLayer('overture-road-labels', 'overture-transportation', 'segment', palette, {
      minzoom: 13,
      layout: {
        'text-field': ['coalesce', ['get', '@name'], ''],
        'text-font': LABEL_FONT,
        'text-size': 11,
        'symbol-placement': 'line',
      },
    }),
    labelLayer('overture-place-labels', 'overture-divisions', 'division', palette, {
      filter: ['in', ['get', 'class'], ['literal', ['country', 'region', 'county', 'locality']]],
    }),
    {
      id: 'overture-places',
      type: 'circle',
      source: 'overture-places',
      'source-layer': 'place',
      minzoom: 16,
      paint: {
        'circle-radius': 3,
        'circle-color': palette.place,
        'circle-stroke-color': palette.labelHalo,
        'circle-stroke-width': 1,
      },
    },
    labelLayer('overture-place-names', 'overture-places', 'place', palette, { minzoom: 17 }),
  ];
}

/** MapLibre style for the Overture PMTiles basemap. */
export function buildOvertureBasemapStyle(
  options: OvertureBasemapStyleOptions = {}
): Record<string, unknown> {
  const theme = options.theme ?? 'light';
  const release = options.release?.trim() || OVERTURE_BASEMAP_RELEASE;
  const baseUrl = options.baseUrl?.trim() || OVERTURE_TILES_BASE_URL;
  const palette = paletteFor(theme);

  return {
    version: 8,
    name: `Overture ${theme}`,
    glyphs: GLYPHS_URL,
    sources: {
      'overture-base': vectorSource('base', release, baseUrl),
      'overture-buildings': vectorSource('buildings', release, baseUrl),
      'overture-transportation': vectorSource('transportation', release, baseUrl),
      'overture-divisions': vectorSource('divisions', release, baseUrl),
      'overture-places': vectorSource('places', release, baseUrl),
    },
    layers: basemapLayers(palette),
  };
}

export function overtureBasemapTheme(styleName?: string): OvertureBasemapTheme {
  const key = styleName?.trim().toLowerCase() ?? '';
  if (key === 'dark' || key === 'dataviz-dark' || key.endsWith('-dark')) return 'dark';
  return 'light';
}
