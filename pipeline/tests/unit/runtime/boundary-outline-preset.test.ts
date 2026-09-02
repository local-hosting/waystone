import { describe, expect, it } from 'vitest';
import { boundaryOutlinePresetConfig } from '../../../../src/map/boundary-outline-preset.js';

describe('fieldwise-shapes boundary outline preset', () => {
  it('boundaryOutlinePresetConfig applies state polygon source defaults', () => {
    const config = boundaryOutlinePresetConfig('state', {
      polygonSourceId: 'state-demo-polygons',
      lineSourceId: 'state-demo-lines',
      fillLayerId: 'state-demo-fill',
      lineLayerId: 'state-demo-line',
      lineColor: '#ffffff',
      lineWidth: 1,
    });

    expect(config.polygonSourceOptions).toBeDefined();
    expect(config.lineMinzoom).toBe(2);
  });

  it('boundaryOutlinePresetConfig keeps explicit lineMinzoom', () => {
    const config = boundaryOutlinePresetConfig('county', {
      polygonSourceId: 'county-demo-polygons',
      lineSourceId: 'county-demo-lines',
      fillLayerId: 'county-demo-fill',
      lineLayerId: 'county-demo-line',
      lineColor: '#000000',
      lineWidth: 0.5,
      lineMinzoom: 5,
    });

    expect(config.lineMinzoom).toBe(5);
  });
});
