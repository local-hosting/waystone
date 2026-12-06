import { describe, expect, it } from 'vitest';
import {
  buildMaptilerStyleUrl,
  createTileCdnTransformFromEnv,
  resolveMapStyleUrlFromEnv,
  resolveMaptilerStaticMapsBase,
  resolveTileApiUrlFromEnv,
} from '../../../config/tile-cdn';

describe('tile CDN env', () => {
  it('reads WAYSTONE_MAP_STYLE_URL', () => {
    expect(
      resolveMapStyleUrlFromEnv({
        WAYSTONE_MAP_STYLE_URL: 'https://tiles.example.com/styles/dark/style.json',
      })
    ).toBe('https://tiles.example.com/styles/dark/style.json');
  });

  it('rewrites static maps base from WAYSTONE_TILE_API_URL', () => {
    expect(
      resolveMaptilerStaticMapsBase({
        WAYSTONE_TILE_API_URL: 'https://tiles.example.com/',
      })
    ).toBe('https://tiles.example.com/maps');
  });

  it('builds style URL from tile API prefix', () => {
    expect(
      buildMaptilerStyleUrl('dataviz-dark', 'test-key', {
        WAYSTONE_TILE_API_URL: 'https://tiles.example.com/',
      })
    ).toBe('https://tiles.example.com/maps/dataviz-dark/style.json?key=test-key');
  });

  it('prefers explicit WAYSTONE_MAP_STYLE_URL over style name', () => {
    expect(
      buildMaptilerStyleUrl('dataviz-dark', 'test-key', {
        WAYSTONE_MAP_STYLE_URL: 'https://tiles.example.com/custom/style.json',
      })
    ).toBe('https://tiles.example.com/custom/style.json');
  });

  it('creates transform when tile CDN prefixes are set', () => {
    const transform = createTileCdnTransformFromEnv({
      WAYSTONE_TILE_API_URL: 'https://tiles.example.com/',
    });
    expect(transform).toBeTypeOf('function');
    expect(transform!('https://api.maptiler.com/maps/basic/style.json').url).toBe(
      'https://tiles.example.com/maps/basic/style.json'
    );
  });

  it('returns undefined transform when tile CDN env is unset', () => {
    expect(createTileCdnTransformFromEnv({})).toBeUndefined();
    expect(resolveTileApiUrlFromEnv({})).toBeUndefined();
  });
});
