import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const themeCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../theme.css'),
  'utf8'
);

describe('ws-control-fullscreen pop icon', () => {
  it('uses a rectangle with diagonal arrow for display fullscreen (not four-corner expand)', () => {
    expect(themeCss).toMatch(
      /\.maplibregl-ctrl button\.maplibregl-ctrl-fullscreen \.maplibregl-ctrl-icon[\s\S]*?background-image:\s*url\("data:image\/svg\+xml/
    );
    expect(themeCss).toMatch(
      /\.mapboxgl-ctrl button\.mapboxgl-ctrl-fullscreen \.mapboxgl-ctrl-icon[\s\S]*?background-image:\s*url\("data:image\/svg\+xml/
    );
    expect(themeCss).toMatch(
      /ctrl-fullscreen[\s\S]*?background-image:[\s\S]*?!important/,
    );
    // Pop glyph: rounded frame + diagonal expand arrows
    expect(themeCss).toMatch(/ctrl-fullscreen[\s\S]*?rect x='3\.5' y='3\.5'/);
    expect(themeCss).toMatch(/ctrl-fullscreen[\s\S]*?M14 7h3v3M17 7l-5 5M10 17H7v-3M7 17l5-5/);
    // Must not reuse the MapLibre four-corner expand path on the stock control
    expect(themeCss).not.toMatch(
      /ctrl-fullscreen[\s\S]{0,400}M24 16v5\.5c0 1\.75/
    );
  });
});
