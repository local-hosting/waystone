import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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