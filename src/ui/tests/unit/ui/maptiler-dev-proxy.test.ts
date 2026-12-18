import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  createMapTilerDevTransformRequest,
  httpUrlFromMainThreadGeoProxy,
  inlineMapTilerTileJsonSources,
  installMainThreadGeoProxyProtocol,
  rewriteMapTilerStyleResourceUrls,
  rewriteMapTilerUrl,
  toMainThreadGeoProxyUrl,
} from '../../../dev-proxy/maptiler-dev-proxy';

describe('installMainThreadGeoProxyProtocol', () => {
  it('registers on the map library it is given, once per library', () => {
    const sdk = { addProtocol: vi.fn() };
    const other = { addProtocol: vi.fn() };
    installMainThreadGeoProxyProtocol(sdk);
    installMainThreadGeoProxyProtocol(sdk);
    installMainThreadGeoProxyProtocol(other);
    expect(sdk.addProtocol).toHaveBeenCalledTimes(1);
    expect(sdk.addProtocol).toHaveBeenCalledWith('localgeo', expect.any(Function));
    expect(other.addProtocol).toHaveBeenCalledTimes(1);
  });
});

describe('toMainThreadGeoProxyUrl', () => {
  const origin = 'http://localhost:3020';

  it('sends same-origin proxy tiles through the main-thread scheme', () => {
    expect(toMainThreadGeoProxyUrl('/__geo/maptiler-api/tiles/v3/1/2/3.pbf?key=x', origin)).toBe(
      'localgeo://localhost:3020/__geo/maptiler-api/tiles/v3/1/2/3.pbf?key=x'
    );
    expect(
      toMainThreadGeoProxyUrl('http://localhost:3020/__geo/maptiler-cdn/sprite.json', origin)
    ).toBe('localgeo://localhost:3020/__geo/maptiler-cdn/sprite.json');
  });

  it('leaves direct MapTiler URLs and other hosts alone', () => {
    expect(toMainThreadGeoProxyUrl('https://api.maptiler.com/tiles/v3/1/2/3.pbf', origin)).toBe(
      'https://api.maptiler.com/tiles/v3/1/2/3.pbf'
    );
    expect(toMainThreadGeoProxyUrl('http://example.com/__geo/maptiler-api/tiles/1', origin)).toBe(
      'http://example.com/__geo/maptiler-api/tiles/1'
    );
  });

  it('round-trips to an http URL on the page protocol', () => {
    const proxied = toMainThreadGeoProxyUrl('/__geo/maptiler-api/tiles/1', origin);
    expect(httpUrlFromMainThreadGeoProxy(proxied, 'http:')).toBe(
      'http://localhost:3020/__geo/maptiler-api/tiles/1'
    );
  });
});

describe('rewriteMapTilerUrl', () => {
  it('rewrites api and cdn URLs when enabled', () => {
    const options = { enabled: true };
    expect(
      rewriteMapTilerUrl('https://api.maptiler.com/maps/basic/style.json?key=x', options)
    ).toBe('/__geo/maptiler-api/maps/basic/style.json?key=x');
    expect(rewriteMapTilerUrl('https://cdn.maptiler.com/foo', options)).toBe('/__geo/maptiler-cdn/foo');
  });

  it('passes through when disabled', () => {
    const url = 'https://api.maptiler.com/tiles.json';
    expect(rewriteMapTilerUrl(url, { enabled: false })).toBe(url);
  });
});

describe('rewriteMapTilerStyleResourceUrls', () => {
  const transformRequest = createMapTilerDevTransformRequest({ enabled: true });

  it('rewrites embedded source, sprite, and glyph URLs', () => {
    const style: Record<string, unknown> = {
      version: 8,
      sources: {
        land: {
          url: 'https://api.maptiler.com/tiles/land/tiles.json?key=x',
          type: 'vector',
        },
        dem: {
          tiles: ['https://api.maptiler.com/tiles/dem/{z}/{x}/{y}.png?key=x'],
          type: 'raster',
        },
      },
      sprite: 'https://api.maptiler.com/maps/backdrop-dark/sprite?key=x',
      glyphs: 'https://api.maptiler.com/fonts/{fontstack}/{range}.pbf?key=x',
    };

    rewriteMapTilerStyleResourceUrls(style, transformRequest);

    expect((style.sources as Record<string, { url: string }>).land.url).toBe(
      '/__geo/maptiler-api/tiles/land/tiles.json?key=x'
    );
    expect((style.sources as Record<string, { tiles: string[] }>).dem.tiles[0]).toBe(
      `localgeo://${location.host}/__geo/maptiler-api/tiles/dem/{z}/{x}/{y}.png?key=x`
    );
    expect(style.sprite).toBe('/__geo/maptiler-api/maps/backdrop-dark/sprite?key=x');
    expect(style.glyphs).toBe('/__geo/maptiler-api/fonts/{fontstack}/{range}.pbf?key=x');
  });
});

describe('inlineMapTilerTileJsonSources', () => {
  const transformRequest = createMapTilerDevTransformRequest({ enabled: true });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('inlines proxied tile templates and drops TileJSON url', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string) => ({
        ok: true,
        json: async () => ({
          tiles: ['https://api.maptiler.com/tiles/v3/{z}/{x}/{y}.pbf?key=x'],
          minzoom: 0,
          maxzoom: 15,
          bounds: [-180, -85, 180, 85],
        }),
      }))
    );

    const style: Record<string, unknown> = {
      version: 8,
      sources: {
        maptiler_planet: {
          url: '/__maptiler-api/tiles/v3/tiles.json?key=x',
          type: 'vector',
        },
      },
    };

    await inlineMapTilerTileJsonSources(style, transformRequest);

    const planet = (style.sources as Record<string, Record<string, unknown>>).maptiler_planet;
    expect(planet.url).toBeUndefined();
    const tile = (planet.tiles as string[])[0];
    expect(tile).toContain('/__geo/maptiler-api/tiles/v3/{z}/{x}/{y}.pbf?key=x');
    // Without maxzoom, MapLibre requests z16+ tiles that MapTiler rejects ("Out of bounds").
    expect(planet.minzoom).toBe(0);
    expect(planet.maxzoom).toBe(15);
    expect(planet.bounds).toEqual([-180, -85, 180, 85]);
  });

  it('leaves source unchanged when TileJSON fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
      }))
    );

    const style: Record<string, unknown> = {
      version: 8,
      sources: {
        maptiler_planet: {
          url: '/__maptiler-api/tiles/v3/tiles.json?key=x',
          type: 'vector',
        },
      },
    };

    await inlineMapTilerTileJsonSources(style, transformRequest);

    const planet = (style.sources as Record<string, Record<string, unknown>>).maptiler_planet;
    expect(planet.url).toBe('/__maptiler-api/tiles/v3/tiles.json?key=x');
    expect(planet.tiles).toBeUndefined();
  });
});
