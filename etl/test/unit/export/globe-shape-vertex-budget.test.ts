import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import {
  capGeoJsonRingToMaxPoints,
  MAPLIBRE_RING_VERTEX_BUDGET,
  ringSelfIntersectionCount,
  STATE_OUTLINE_MAX_RING_POINTS,
} from '../../../core/publish/globe-shape-vertex-budget.js';

describe('globe-shape-vertex-budget', () => {
  it('caps Oklahoma TIGER ring without self-intersections', () => {
    const statesSrc = censusAdapterPaths.statesAll;
    if (!fs.existsSync(statesSrc)) return;

    const raw = JSON.parse(fs.readFileSync(statesSrc, 'utf8')) as {
      features?: { properties?: { stateCode?: string }; geometry?: { coordinates?: number[][][] } }[];
    };
    const ok = raw.features?.find((f) => f.properties?.stateCode === 'ok');
    const ring = ok?.geometry?.coordinates?.[0];
    expect(ring?.length).toBeGreaterThan(STATE_OUTLINE_MAX_RING_POINTS);

    const capped = capGeoJsonRingToMaxPoints(ring!, STATE_OUTLINE_MAX_RING_POINTS);
    expect(capped.length).toBeLessThanOrEqual(MAPLIBRE_RING_VERTEX_BUDGET);
    expect(ringSelfIntersectionCount(capped)).toBe(0);
  }, 60_000);

  it('rejects bow-tie rings in self-intersection check', () => {
    const bowTie: [number, number][] = [
      [0, 0],
      [1, 1],
      [1, 0],
      [0, 1],
      [0, 0],
    ];
    expect(ringSelfIntersectionCount(bowTie)).toBeGreaterThan(0);
  });
});
