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

  it('keeps dark land, water, roads, and labels distinct', () => {
    const style = buildOvertureBasemapStyle({ theme: 'dark' });
    const layers = style.layers as Array<{ id: string; paint?: Record<string, string> }>;
    const paint = (id: string, key: string) =>
      layers.find((layer) => layer.id === id)?.paint?.[key] ?? '';
    const land = paint('overture-land', 'fill-color');
    const contrastRatio = (left: string, right: string) => {
      const channel = (value: number) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (hex: string) => {
        const clean = hex.replace('#', '');
        const [r, g, b] = [0, 2, 4].map((offset) => Number.parseInt(clean.slice(offset, offset + 2), 16));
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      };
      const lighter = Math.max(luminance(left), luminance(right));
      const darker = Math.min(luminance(left), luminance(right));
      return (lighter + 0.05) / (darker + 0.05);
    };
    expect(contrastRatio(paint('overture-water', 'fill-color'), land)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(paint('overture-roads', 'line-color'), land)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(paint('overture-roads-major', 'line-color'), land)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(paint('overture-place-labels', 'text-color'), land)).toBeGreaterThanOrEqual(7);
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
          paint: { 'background-color': '#101218' },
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
    expect(overtureBasemapTheme('tokyo-night-dark')).toBe('dark');
    expect(overtureBasemapTheme('tokyo-night-light')).toBe('light');
    expect(overtureBasemapTheme('dataviz-dark')).toBe('dark');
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
