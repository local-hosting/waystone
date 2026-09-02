import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  coalescePolygonParts,
  exteriorOnlyGeometry,
  optimizeCdnOutlineGeometry,
} from '../../../core/publish/cdn-outline-geometry.js';

describe('cdn-outline-geometry', () => {
  it('exteriorOnlyGeometry drops interior rings', () => {
    const geometry = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
          [0, 0],
        ],
        [
          [0.5, 0.5],
          [1.5, 0.5],
          [1.5, 1.5],
          [0.5, 1.5],
          [0.5, 0.5],
        ],
      ],
    };

    const exterior = exteriorOnlyGeometry(geometry);
    expect(exterior.type).toBe('Polygon');
    if (exterior.type === 'Polygon') {
      expect(exterior.coordinates).toHaveLength(1);
    }
  });

  it('coalescePolygonParts merges adjacent shells into one polygon', () => {
    const geometry = {
      type: 'MultiPolygon' as const,
      coordinates: [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
        [
          [
            [1, 0],
            [2, 0],
            [2, 1],
            [1, 1],
            [1, 0],
          ],
        ],
      ],
    };

    const coalesced = coalescePolygonParts(geometry);
    expect(coalesced.type).toBe('Polygon');
    if (coalesced.type === 'Polygon') {
      expect(coalesced.coordinates).toHaveLength(1);
    }
  });

  it('optimizeCdnOutlineGeometry returns exterior-only polygon', () => {
    const optimized = optimizeCdnOutlineGeometry({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
          [0, 0],
        ],
        [
          [0.5, 0.5],
          [1.5, 0.5],
          [1.5, 1.5],
          [0.5, 1.5],
          [0.5, 0.5],
        ],
      ],
    });

    expect(optimized.type).toBe('Polygon');
    if (optimized.type === 'Polygon') {
      expect(optimized.coordinates).toHaveLength(1);
    }
  });

  it('optimizeCdnOutlineGeometry collapses short orthogonal outer-ring notches', () => {
    const optimized = optimizeCdnOutlineGeometry({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [0.001, 0],
          [0.001, 0.001],
          [0.002, 0.001],
          [0.002, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    });

    expect(optimized.type).toBe('Polygon');
    if (optimized.type === 'Polygon') {
      expect(optimized.coordinates[0]!.length).toBeLessThan(9);
    }
  });
});
