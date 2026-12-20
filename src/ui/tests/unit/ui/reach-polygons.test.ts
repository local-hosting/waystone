import { describe, expect, it } from 'vitest';
import { reachPolygonsForPoints } from '../../../utils/map-surface/geodesic-circle';

describe('reachPolygonsForPoints', () => {
  it('draws one geodesic ring per origin', () => {
    const reach = reachPolygonsForPoints({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { name: 'A' }, geometry: { type: 'Point', coordinates: [-74.006, 40.7128] } },
        { type: 'Feature', properties: { name: 'B' }, geometry: { type: 'Point', coordinates: [-87.6298, 41.8781] } },
      ],
    }, 800);
    expect(reach.features).toHaveLength(2);
    expect(reach.features.every((feature) => feature.geometry.type === 'Polygon')).toBe(true);
    expect(reach.features[0]?.geometry.coordinates[0]?.length).toBeGreaterThan(8);
  });
});
