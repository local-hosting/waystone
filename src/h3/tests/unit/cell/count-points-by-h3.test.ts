import { describe, expect, it } from 'vitest';
import { coordinatesToH3 } from '../../../src/geometry/core';
import { countPointsByH3 } from '../../../src/cell/count-points-by-h3';

describe('countPointsByH3', () => {
  it('bins nearby points into one H3 count polygon', () => {
    const hex = countPointsByH3([
      [-74.006, 40.7128],
      [-74.01, 40.72],
      [-87.6298, 41.8781],
    ], 4);
    expect(hex.features).toHaveLength(2);
    expect(hex.features.map((feature) => feature.properties?.count).sort()).toEqual([1, 2]);
    const nyc = coordinatesToH3(4)([40.7128, -74.006]);
    expect(hex.features.some((feature) => feature.properties?.h3 === nyc)).toBe(true);
    expect(hex.features.every((feature) => feature.geometry.type === 'Polygon')).toBe(true);
  });
});
