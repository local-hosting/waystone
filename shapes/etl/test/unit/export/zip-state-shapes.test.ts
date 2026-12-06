import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readStateShapesForZipLookup, stateAbbrFromLatLngWithShapes } from '../../../src/census/zip-state-shapes.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';

const hasStateShapes = existsSync(censusAdapterPaths.statesAll);

describe('zip-state-shapes', () => {
  it.skipIf(!hasStateShapes)('assigns Nevada ZIP centroid to nv, not ca', () => {
    const shapes = readStateShapesForZipLookup(censusAdapterPaths.statesAll);
    expect(stateAbbrFromLatLngWithShapes(39.5297, -119.819, shapes)).toBe('nv');
  });

  it.skipIf(!hasStateShapes)('assigns Puerto Rico ZIP centroid to pr', () => {
    const shapes = readStateShapesForZipLookup(censusAdapterPaths.statesAll);
    expect(stateAbbrFromLatLngWithShapes(18.4655, -66.1057, shapes)).toBe('pr');
  });
});
