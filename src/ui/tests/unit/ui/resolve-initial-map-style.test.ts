import { describe, expect, it } from 'vitest';
import { resolveInitialMapStyle } from '../../../components/elements/map/style/resolve-initial-map-style';

describe('resolveInitialMapStyle', () => {
  it('prefers host style-url over theme mapStyle', () => {
    expect(
      resolveInitialMapStyle({
        styleUrl: 'mapbox://styles/example/light',
        themeMapStyle: 'dataviz',
        mapStyleAttr: null,
        systemMapStyle: 'dataviz-dark',
      })
    ).toBe('mapbox://styles/example/light');
  });

  it('keeps Open Maps and Protomaps off MapTiler style names', () => {
    expect(
      resolveInitialMapStyle({
        provider: 'open-maps',
        themeName: 'light',
        themeMapStyle: 'dataviz',
        systemMapStyle: 'dataviz-dark',
      })
    ).toBe('light');
    expect(
      resolveInitialMapStyle({
        provider: 'protomaps',
        themeName: 'dark',
        themeMapStyle: 'dataviz-dark',
      })
    ).toBe('dark');
    expect(
      resolveInitialMapStyle({
        provider: 'overture',
        themeName: 'dark',
        themeMapStyle: 'dataviz-dark',
      })
    ).toBe('dark');
    expect(
      resolveInitialMapStyle({
        provider: 'open-maps',
        themeName: 'solarized-dark',
        themeMapStyle: 'dataviz-dark',
      })
    ).toBe('dark');
    expect(
      resolveInitialMapStyle({
        provider: 'protomaps',
        themeName: 'catppuccin-light',
        themeMapStyle: 'dataviz',
      })
    ).toBe('light');
    expect(
      resolveInitialMapStyle({
        provider: 'overture',
        themeName: 'solarized-dark',
        themeMapStyle: 'dataviz-dark',
      })
    ).toBe('dark');
    expect(
      resolveInitialMapStyle({
        provider: 'open-maps',
        themeName: 'tokyo-night-dark',
        themeMapStyle: 'dataviz-dark',
      })
    ).toBe('dark');
    expect(
      resolveInitialMapStyle({
        provider: 'open-maps',
        themeName: 'tokyo-night-light',
        themeMapStyle: 'dataviz',
      })
    ).toBe('light');
    expect(
      resolveInitialMapStyle({
        provider: 'protomaps',
        styleUrl: 'pmtiles://https://example.test/basemap.pmtiles',
        themeName: 'light',
        themeMapStyle: 'dataviz',
      })
    ).toBe('pmtiles://https://example.test/basemap.pmtiles');
  });

  it('falls back to map-style then theme then system', () => {
    expect(
      resolveInitialMapStyle({
        styleUrl: '',
        mapStyleAttr: 'streets',
        themeMapStyle: 'dataviz',
        systemMapStyle: 'dataviz-dark',
      })
    ).toBe('streets');

    expect(
      resolveInitialMapStyle({
        styleUrl: null,
        mapStyleAttr: null,
        themeMapStyle: 'dataviz',
        systemMapStyle: 'dataviz-dark',
      })
    ).toBe('dataviz');
  });
});
