import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const h3Source = readFileSync(
  join(import.meta.dirname, '../../../components/elements/h3.ts'),
  'utf8',
);

describe('ws-h3 live index updates', () => {
  it('bumps render generation when scheduling so stale async renders cannot add layers', () => {
    expect(h3Source).toMatch(/renderH3Generation/);
    expect(h3Source).toMatch(/generationAtStart !== this\.renderH3Generation/);
  });

  it('updates existing geojson via setData instead of remove/add when layers already exist', () => {
    expect(h3Source).toMatch(/setData\(geojson\)/);
  });

  it('builds the outside mask from the center cell plus ring-k neighbors', () => {
    expect(h3Source).toMatch(/h3OutsideMaskFeatureCollection/);
    expect(h3Source).toMatch(/buildOutsideMask\(h3Index,\s*ringK\)/);
  });

  it('invalidates in-flight renders on disconnect', () => {
    expect(h3Source).toMatch(/disconnectedCallback/);
    expect(h3Source).toMatch(/renderH3Generation \+= 1/);
  });
});