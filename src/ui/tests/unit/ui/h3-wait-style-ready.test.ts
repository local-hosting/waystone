import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import '../../../components/elements/h3';

const h3Source = readFileSync(
  join(import.meta.dirname, '../../../components/elements/h3.ts'),
  'utf8',
);
const baseSource = readFileSync(
  join(import.meta.dirname, '../../../components/base-element.ts'),
  'utf8',
);
const mapChildSource = readFileSync(
  join(import.meta.dirname, '../../../components/map-child-element.ts'),
  'utf8',
);

describe('ws-h3 style ready gate', () => {
  it('paints the inner cell while the outer mask source is still loading', async () => {
    const addSource = vi.fn();
    const addLayer = vi.fn();
    const map = {
      getStyle: () => ({ version: 8 }),
      isStyleLoaded: () => addSource.mock.calls.length === 0,
      addSource,
      addLayer,
    };
    const host = Object.assign(document.createElement('ws-map'), {
      getMap: () => map,
      whenStyleReady: async () => {},
    });
    host.innerHTML = `
      <ws-h3 h3-index="852a3067fffffff" mask-outside="true" stroke-width="0"></ws-h3>
      <ws-h3 h3-index="882a306603fffff" color="#2563eb" stroke-color="#2563eb"></ws-h3>
    `;
    document.body.appendChild(host);
    try {
      await vi.waitFor(() => {
        expect(addLayer).toHaveBeenCalledWith(expect.objectContaining({
          id: expect.stringMatching(/^h3-mask-fill-/),
          paint: expect.objectContaining({
            'fill-antialias': false,
            'fill-outline-color': 'transparent',
          }),
        }));
        expect(addLayer).toHaveBeenCalledWith(expect.objectContaining({
          type: 'fill',
          paint: expect.objectContaining({
            'fill-color': '#2563eb',
            'fill-outline-color': 'transparent',
          }),
        }));
        expect(addLayer).toHaveBeenCalledWith(expect.objectContaining({
          type: 'line', paint: expect.objectContaining({ 'line-color': '#2563eb' }),
        }));
      });
    } finally {
      host.remove();
    }
  });

  it('waits for map style before addSource (avoids Style is not done loading)', () => {
    expect(h3Source).toMatch(/isMapStyleReady\(\)/);
    expect(h3Source).toMatch(/waitForMapStyleReady\(\)/);
    expect(h3Source.indexOf('isMapStyleReady')).toBeLessThan(h3Source.indexOf('addSource'));
  });

  it('drops cached layer indices on map unload so Vite HMR can re-render hexes', () => {
    expect(h3Source).toMatch(/onMapUnload\(\)/);
    expect(h3Source).toMatch(/currentH3Index = null/);
    expect(h3Source).toMatch(/removeH3\(\)/);
  });

  it('does not probe isStyleLoaded before a MapLibre style exists', () => {
    expect(baseSource).toMatch(/getStyle.call\(this\.map\) != null/);
    expect(mapChildSource).toMatch(/getStyle.call\(this\.map\) == null/);
  });

  it('discards controls created after provider or map teardown', () => {
    expect(baseSource).toMatch(/const mapAtStart = this\.map/);
    expect(baseSource).toMatch(/const providerAtStart/);
    expect(baseSource).toMatch(/this\.map !== mapAtStart/);
    expect(baseSource).toMatch(/await this\.waitForMapLoad\(\)/);
  });
});