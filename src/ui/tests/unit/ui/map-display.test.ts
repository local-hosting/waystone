import { describe, expect, it } from 'vitest';
import {
  buildWsMapDisplayAttrs,
  resolveWsMapStyleUrl,
} from '../../../map-display';

describe('ws-map display attributes', () => {
  it('builds vendor-neutral map attributes', () => {
    expect(buildWsMapDisplayAttrs({
      provider: 'mapbox',
      accessToken: 'token',
      styleUrls: {
        light: 'mapbox://styles/example/light',
        dark: 'mapbox://styles/example/dark',
      },
    }, 'dark')).toEqual({
      provider: 'mapbox',
      theme: 'dark',
      'access-token': 'token',
      'style-url': 'mapbox://styles/example/dark',
    });
  });

  it('prefers a single explicit style URL', () => {
    expect(resolveWsMapStyleUrl({
      provider: 'maptiler',
      apiKey: 'key',
      styleUrl: 'https://example.test/style.json',
      styleUrls: { light: 'https://example.test/light.json' },
    }, 'light')).toBe('https://example.test/style.json');
  });
});
