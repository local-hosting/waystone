import { describe, expect, it, vi } from 'vitest';
import { fitWorldBounds, lockWorldView } from '../../../utils/fit-world-bounds';

function mockMap() {
  return {
    getCanvas: () => ({ clientWidth: 800, clientHeight: 300 }),
    getMinZoom: vi.fn(() => 0),
    getMaxZoom: vi.fn(() => 18),
    setMinZoom: vi.fn(),
    setRenderWorldCopies: vi.fn(),
    setProjection: vi.fn(),
    easeTo: vi.fn(),
  };
}

describe('lockWorldView', () => {
  it('disables world copies and raises min zoom to fill the canvas', () => {
    const map = mockMap();
    lockWorldView(map);
    expect(map.setRenderWorldCopies).toHaveBeenCalledWith(false);
    expect(map.setProjection).toHaveBeenCalledWith('mercator');
    expect(map.setMinZoom).toHaveBeenCalled();
    expect(map.setMinZoom.mock.calls[0][0]).toBeGreaterThan(0);
  });
});

describe('fitWorldBounds', () => {
  it('eases the camera to a fitted center and zoom', () => {
    const map = mockMap();
    fitWorldBounds(map, [-74.02, 40.7, -73.97, 40.74], { duration: 0 });
    expect(map.easeTo).toHaveBeenCalled();
    const camera = map.easeTo.mock.calls[0][0] as { center: [number, number]; zoom: number };
    expect(camera.center[0]).toBeCloseTo(-73.995, 2);
    expect(camera.zoom).toBeGreaterThan(10);
  });
});
