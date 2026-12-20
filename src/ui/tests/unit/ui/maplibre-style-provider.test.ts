import { describe, expect, it, vi } from 'vitest';
import {
  presetForProvider,
  resolvePresetStyle,
} from '../../../providers/provider-presets';
import {
  MapLibreStyleUIProvider,
  sanitizeMapLibreStyleObject,
} from '../../../providers/maplibre-style-provider';

describe('MapLibre style provider presets', () => {
  it('resolves OpenFreeMap and CARTO themes', () => {
    expect(resolvePresetStyle('open-maps', {}, 'dark')).toBe(
      'https://tiles.openfreemap.org/styles/dark'
    );
    expect(resolvePresetStyle('carto', {}, 'dark')).toBe(
      'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
    );
  });

  it('treats Tokyo Night as night, and still uses the dark basemap for night and dark names', () => {
    expect(resolvePresetStyle('open-maps', {}, 'tokyo-night-dark')).toBe(
      'https://tiles.openfreemap.org/styles/dark'
    );
    expect(resolvePresetStyle('open-maps', {}, 'tokyo-night-light')).toBe(
      'https://tiles.openfreemap.org/styles/bright'
    );
    expect(resolvePresetStyle('open-maps', {}, 'dataviz-dark')).toBe(
      'https://tiles.openfreemap.org/styles/dark'
    );
    expect(resolvePresetStyle('open-maps', {}, 'solarized-dark')).toBe(
      'https://tiles.openfreemap.org/styles/dark'
    );
  });

  it('prefers an explicit style URL', () => {
    expect(resolvePresetStyle('here', { styleUrl: 'https://example.test/style.json' })).toBe(
      'https://example.test/style.json'
    );
  });

  it('lets a theme swap replace a stock Open Maps style URL', () => {
    expect(
      resolvePresetStyle(
        'open-maps',
        { styleUrl: 'https://tiles.openfreemap.org/styles/bright' },
        'dark',
      ),
    ).toBe('https://tiles.openfreemap.org/styles/dark');
    expect(
      resolvePresetStyle(
        'open-maps',
        { styleUrl: 'https://tiles.openfreemap.org/styles/dark' },
        'light',
      ),
    ).toBe('https://tiles.openfreemap.org/styles/bright');
  });

  it('coalesces a missing ref length outside the shield sprite range', () => {
    const style = sanitizeMapLibreStyleObject({
      version: 8,
      layers: [{
        id: 'highway-shield-non-us',
        filter: ['all', ['<=', ['get', 'ref_length'], 6]],
        layout: {
          'icon-image': ['concat', 'road_', ['get', 'ref_length']],
          'symbol-sort-key': ['get', 'sort_key'],
        },
      }],
    });
    expect(style).toMatchObject({
      layers: [{
        id: 'highway-shield-non-us',
        filter: [
          'all',
          ['<=', ['coalesce', ['get', 'ref_length'], 7], 6],
          ['>=', ['coalesce', ['get', 'ref_length'], 7], 1],
        ],
        layout: {
          'icon-image': ['concat', 'road_', ['coalesce', ['get', 'ref_length'], 7]],
          'symbol-sort-key': ['coalesce', ['get', 'sort_key'], 0],
        },
      }],
    });
  });

  it('builds an OSM raster style', () => {
    const style = resolvePresetStyle('osm', {});
    expect(style).toMatchObject({
      version: 8,
      sources: {
        waystoneRaster: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        },
      },
    });
  });

  it('exposes credential parameters for hosted providers', () => {
    expect(presetForProvider('stadia')?.apiKeyParam).toBe('api_key');
    expect(presetForProvider('esri')?.apiKeyParam).toBe('token');
  });

  it('preserves and resolves Esri sprite URLs', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({
        sprite: '../sprites/sprite',
        glyphs: '../fonts/{fontstack}/{range}.pbf',
        sources: {},
        layers: [],
      }), { status: 200 })
    );

    try {
      const provider = new MapLibreStyleUIProvider('esri');
      const style = await provider.resolveStyleForTheme('light');
      expect(style).toMatchObject({
        sprite:
          'https://basemaps.arcgis.com/arcgis/rest/services/World_Basemap_v2/VectorTileServer/resources/sprites/sprite',
        glyphs:
          'https://basemaps.arcgis.com/arcgis/rest/services/World_Basemap_v2/VectorTileServer/resources/fonts/{fontstack}/{range}.pbf',
      });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('falls back to OSM raster when OpenFreeMap style loading fails', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch')
    );

    try {
      const provider = new MapLibreStyleUIProvider('open-maps');
      const style = await provider.resolveStyleForTheme('light');
      expect(style).toMatchObject({
        version: 8,
        sources: {
          waystoneRaster: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          },
        },
      });
    } finally {
      fetchMock.mockRestore();
    }
  });
});
