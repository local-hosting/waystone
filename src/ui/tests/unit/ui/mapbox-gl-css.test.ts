import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const uiSrc = resolve(import.meta.dirname, '../../../');

function read(rel: string): string {
  return readFileSync(resolve(uiSrc, rel), 'utf8');
}

describe('Mapbox GL CSS load detection (Vite injects style tags without href)', () => {
  it('exposes isMapboxGlCssApplied / isMapboxGlCssLoaded and waits after CSS import', () => {
    const source = read('utils/mapbox-gl-css.ts');
    expect(source).toMatch(/export function isMapboxGlCssApplied/);
    expect(source).toMatch(/export function isMapboxGlCssLoaded/);
    expect(source).toMatch(/waitForMapboxGlCssApplied/);
    expect(source).toMatch(/mapboxGlCssReady/);
    expect(source).toMatch(/isMapboxGlCssLoaded/);
    expect(source).toMatch(/mapboxgl-canary/);
    expect(source).toMatch(/ensureMapboxGlCss/);
    expect(source).toMatch(/mapbox-gl\/dist\/mapbox-gl\.css/);
    expect(source).not.toMatch(/maplibre-gl/);
  });

  it('map-connected-init loads the selected provider instead of stylesheet.href', () => {
    const source = read('components/elements/map/map-connected-init.ts');
    expect(source).toMatch(/ensureMapProvider/);
    expect(source).not.toMatch(/sheet\.href\?\.includes\(['"]mapbox-gl['"]\)/);
    expect(source).not.toMatch(/lazy-ui-provider/);
    expect(source).not.toMatch(/maplibre-gl/);
  });

  it('MapboxUIProvider.createMap awaits ensureMapboxGlCss before new Map', () => {
    const source = read('providers/mapbox-provider.ts');
    expect(source).toMatch(/ensureMapboxGlCss/);
    expect(source).toMatch(/mapbox-gl-css/);
    expect(source).not.toMatch(/map-provider-css/);
    const ensureAt = source.indexOf('ensureMapboxGlCss');
    const newMapAt = source.indexOf('new this.sdk.Map');
    expect(ensureAt).toBeGreaterThan(-1);
    expect(newMapAt).toBeGreaterThan(ensureAt);
  });
});
