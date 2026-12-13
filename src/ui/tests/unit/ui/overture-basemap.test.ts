import { describe, expect, it } from 'vitest';
import {
  OVERTURE_BASEMAP_RELEASE,
  buildOvertureBasemapStyle,
  overtureBasemapTheme,
} from '../../../providers/overture-basemap';
import { resolvePresetStyle } from '../../../providers/provider-presets';

describe('overture basemap', () => {
  it('builds a light style from the public theme archives', () => {
    const style = buildOvertureBasemapStyle();
    expect(style).toMatchObject({
      version: 8,
      name: 'Overture light',
      sources: {
        'overture-base': {
          type: 'vector',
          url: `pmtiles://https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/${OVERTURE_BASEMAP_RELEASE}/base.pmtiles`,
        },
      },
    });
    const layers = style.layers as Array<{ id: string; filter?: unknown }>;
    expect(JSON.stringify(layers)).not.toContain('!in');
    expect(layers.map((layer) => layer.id)).toEqual(
      expect.arrayContaining([
        'overture-background',
        'overture-water',
        'overture-buildings',
        'overture-roads-major',
        'overture-place-labels',
      ])
    );
  });

  it('uses the dark palette and an explicit release', () => {
    const style = buildOvertureBasemapStyle({
      theme: 'dark',
      release: '2026-10-21.0',
    });
    expect(style.name).toBe('Overture dark');
    expect(style.layers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'overture-background',
          paint: { 'background-color': '#16181d' },
        }),
      ])
    );
    expect(style.sources).toMatchObject({
      'overture-transportation': {
        url: 'pmtiles://https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-10-21.0/transportation.pmtiles',
      },
    });
  });

  it('resolves the overture provider style from the theme name', () => {
    expect(overtureBasemapTheme('dark')).toBe('dark');
    expect(resolvePresetStyle('overture', {}, 'dark')).toMatchObject({ name: 'Overture dark' });
    expect(resolvePresetStyle('overture', { release: '2026-10-21.0' }, 'light')).toMatchObject({
      sources: {
        'overture-base': {
          url: 'pmtiles://https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-10-21.0/base.pmtiles',
        },
      },
    });
  });
});
