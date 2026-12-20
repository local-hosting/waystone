import { beforeEach, describe, expect, it, vi } from 'vitest';

const mapConstructor = vi.fn();
const addProtocol = vi.fn();

vi.mock('maplibre-gl', () => {
  class Map {
    constructor(options: unknown) {
      mapConstructor(options);
    }
  }
  class NavigationControl {}
  class ScaleControl {}
  class FullscreenControl {}
  class GeolocateControl {}
  class Marker {}
  class Popup {}
  return { Map, NavigationControl, ScaleControl, FullscreenControl, GeolocateControl, Marker, Popup, addProtocol };
});

vi.mock('pmtiles', () => ({
  Protocol: class Protocol {
    tile = vi.fn();
  },
}));

vi.mock('@protomaps/basemaps', () => ({
  namedFlavor: (name: string) => ({ name }),
  layers: () => [{ id: 'background' }],
}));

import {
  buildPmtilesStyle,
  buildProtomapsHostedStyleUrl,
  protomapsFlavorForStyle,
  protomapsLabelLanguage,
  ProtomapsUIProvider,
  resetProtomapsProviderForTests,
  sanitizeProtomapsStyleObject,
} from '../../../providers/protomaps-provider';
import { _resetRegistries, configure } from '../../../providers/registry';

describe('protomaps style', () => {
  it('maps waystone theme names onto Protomaps flavors', () => {
    expect(protomapsFlavorForStyle('dataviz')).toBe('white');
    expect(protomapsFlavorForStyle('dataviz-dark')).toBe('black');
    expect(protomapsFlavorForStyle('streets')).toBe('light');
    expect(protomapsFlavorForStyle('dark')).toBe('dark');
    expect(protomapsFlavorForStyle('tokyo-night-dark')).toBe('dark');
    expect(protomapsFlavorForStyle('tokyo-night-light')).toBe('light');
    expect(protomapsFlavorForStyle('solarized-dark')).toBe('dark');
    expect(protomapsFlavorForStyle('unknown-style')).toBe('light');
  });

  it('builds a hosted style URL and ignores unsafe language codes', () => {
    expect(protomapsLabelLanguage('EN')).toBe('en');
    expect(protomapsLabelLanguage('../x')).toBe('en');
    expect(buildProtomapsHostedStyleUrl('light', 'en', 'k ey')).toBe(
      'https://api.protomaps.com/styles/v5/light/en.json?key=k%20ey'
    );
  });

  it('builds a PMTiles style that points at the archive', () => {
    const style = buildPmtilesStyle(
      {
        namedFlavor: (name: string) => ({ name }),
        layers: () => [{ id: 'background' }],
      },
      'https://example.com/basemap.pmtiles',
      'dark',
      'en'
    );
    const sources = style.sources as { protomaps: { url: string } };
    expect(sources.protomaps.url).toBe('pmtiles://https://example.com/basemap.pmtiles');
    expect(style.sprite).toBe('https://protomaps.github.io/basemaps-assets/sprites/v4/dark');
  });

  it('coalesces missing ref_length values in shield filters', () => {
    const style = sanitizeProtomapsStyleObject({
      layers: [{
        id: 'road',
        filter: ['all', ['<=', ['get', 'ref_length'], 6]],
      }],
    });
    expect(style).toEqual({
      layers: [{
        id: 'road',
        filter: ['all', ['<=', ['coalesce', ['get', 'ref_length'], 0], 6]],
      }],
    });
  });

  it('coalesces nullable Protomaps symbol sort keys', () => {
    const style = sanitizeProtomapsStyleObject({
      layers: [{
        id: 'places_region',
        layout: {
          'symbol-sort-key': ['get', 'sort_key'],
        },
      }],
    });
    expect(style.layers).toEqual([{
      id: 'places_region',
      layout: {
        'symbol-sort-key': ['coalesce', ['get', 'sort_key'], 0],
      },
    }]);
  });

  it('drops remote highway shield layers that require generated images', () => {
    const style = sanitizeProtomapsStyleObject({
      layers: [
        { id: 'road' },
        { id: 'highway-shield-us-interstate' },
        { id: 'road_shield_us' },
      ],
    });
    expect(style.layers).toEqual([{ id: 'road' }]);
  });
});

describe('ProtomapsUIProvider', () => {
  beforeEach(() => {
    mapConstructor.mockClear();
    addProtocol.mockClear();
    resetProtomapsProviderForTests();
    _resetRegistries();
  });

  it('creates a MapLibre map with the hosted style for the theme', async () => {
    const provider = new ProtomapsUIProvider();
    await provider.initialize({ apiKey: 'pm-key' });
    await provider.createMap(document.createElement('div'), {
      lat: 1,
      lng: 2,
      zoom: 3,
      style: 'dataviz-dark',
    });
    const options = mapConstructor.mock.calls[0][0] as { style: string; center: number[] };
    expect(options.style).toBe('https://api.protomaps.com/styles/v5/black/en.json?key=pm-key');
    expect(options.center).toEqual([2, 1]);
    expect(provider.getStyleForTheme('dataviz')).toBe(
      'https://api.protomaps.com/styles/v5/white/en.json?key=pm-key'
    );
  });

  it('uses a configured style URL and a PMTiles archive', async () => {
    configure({ protomaps: { pmtilesUrl: 'https://cdn.example/world.pmtiles', labelLanguage: 'fr' } });
    const provider = new ProtomapsUIProvider();
    await provider.initialize({});
    await provider.createMap(document.createElement('div'), { style: 'light' });
    expect(addProtocol).toHaveBeenCalledWith('pmtiles', expect.any(Function));
    const options = mapConstructor.mock.calls[0][0] as { style: { sources: { protomaps: { url: string } } } };
    expect(options.style.sources.protomaps.url).toBe('pmtiles://https://cdn.example/world.pmtiles');
    expect(provider.getStyleForTheme('dark')).toMatchObject({
      sprite: 'https://protomaps.github.io/basemaps-assets/sprites/v4/dark',
    });
  });

  it('requires a key, style URL, or archive', async () => {
    const provider = new ProtomapsUIProvider();
    await provider.initialize({});
    await expect(provider.createMap(document.createElement('div'), {})).rejects.toThrow(/API key/);
  });

  it('sanitizes an HTTP style resolved for theme changes', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      version: 8,
      layers: [{
        id: 'road_shield_us',
        filter: ['all', ['<=', ['get', 'ref_length'], 6]],
      }],
    }), { status: 200 })) as typeof fetch;

    try {
      const provider = new ProtomapsUIProvider();
      await provider.initialize({
        styleUrl: 'https://tiles.openfreemap.org/styles/bright',
      });
      const resolved = await provider.resolveStyleForTheme('dark');
      expect(resolved).toEqual({
        version: 8,
        layers: [],
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
