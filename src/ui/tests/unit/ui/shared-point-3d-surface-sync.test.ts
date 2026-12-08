import { describe, expect, it, vi } from 'vitest';

import {
  ensureSharedPointFloatingBadgeCircleDepth,
  isSharedPoint3dSurfaceActive,
  revertSharedPointLayersFrom3dExtrusions,
  SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY,
  syncSharedPointLayersFor3dSurface,
} from '../../../utils/paint/shared-point/layer-ids';

describe('shared point 3D surface sync', () => {
  const pointLayerId = 'canvas-places-point';
  const glowLayerId = 'canvas-places-glow';
  const ids = { pointLayerId, glowLayerId };

  it('isSharedPoint3dSurfaceActive is true with terrain or ws-3d-buildings', () => {
    expect(
      isSharedPoint3dSurfaceActive({
        getTerrain: () => ({ source: 'dem' }),
        getLayer: () => null,
      } as never),
    ).toBe(true);
    expect(
      isSharedPoint3dSurfaceActive({
        getTerrain: () => null,
        getLayer: (id: string) => (id === 'ws-3d-buildings' ? { id } : null),
      } as never),
    ).toBe(true);
    expect(
      isSharedPoint3dSurfaceActive({
        getTerrain: () => null,
        getLayer: () => null,
      } as never),
    ).toBe(false);
  });

  it('ensureSharedPointFloatingBadgeCircleDepth pins viewport occlusion on badge stack', () => {
    const layers = new Set([pointLayerId, `${pointLayerId}-glass`]);
    const setPaintProperty = vi.fn();
    const map = {
      getLayer: (id: string) => (layers.has(id) ? { id, type: 'circle' } : null),
      setPaintProperty,
    };
    ensureSharedPointFloatingBadgeCircleDepth(map as never, pointLayerId);
    for (const id of [pointLayerId, `${pointLayerId}-glass`]) {
      expect(setPaintProperty).toHaveBeenCalledWith(
        id,
        'circle-occlusion-opacity',
        SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY,
      );
    }
    expect(setPaintProperty).not.toHaveBeenCalledWith(
      glowLayerId,
      'circle-occlusion-opacity',
      expect.anything(),
    );
  });

  it('revertSharedPointLayersFrom3dExtrusions keeps floated badge occlusion off on flat map', () => {
    const layers = new Set([glowLayerId, pointLayerId]);
    const setPaintProperty = vi.fn();
    const setLayoutProperty = vi.fn();
    const setSlot = vi.fn();
    const map = {
      getLayer: (id: string) => (layers.has(id) ? { id, type: 'circle' } : null),
      setPaintProperty,
      setLayoutProperty,
      setSlot,
    };
    const removePaintProperty = vi.fn();
    const mapWithRemove = { ...map, removePaintProperty };
    revertSharedPointLayersFrom3dExtrusions(mapWithRemove as never, ids);
    expect(setPaintProperty).toHaveBeenCalledWith(pointLayerId, 'circle-occlusion-opacity', 0);
    expect(setPaintProperty).toHaveBeenCalledWith(glowLayerId, 'circle-occlusion-opacity', 1);
    expect(setSlot).not.toHaveBeenCalled();
    expect(setPaintProperty).not.toHaveBeenCalledWith(
      pointLayerId,
      'circle-emissive-strength',
      expect.anything(),
    );
    expect(removePaintProperty).toHaveBeenCalledWith(
      pointLayerId,
      'circle-emissive-strength',
    );
  });

  it('syncSharedPointLayersFor3dSurface keeps badges in basemap slot when only ws-3d-buildings are active', () => {
    const layers = new Set([glowLayerId, pointLayerId]);
    const setPaintProperty = vi.fn();
    const setSlot = vi.fn();
    const map = {
      getTerrain: () => null,
      getLayer: (id: string) => {
        if (id === 'ws-3d-buildings') return { id };
        return layers.has(id) ? { id, type: 'circle' } : null;
      },
      setPaintProperty,
      setLayoutProperty: vi.fn(),
      setSlot,
    };
    syncSharedPointLayersFor3dSurface(map as never, ids);
    expect(setSlot).toHaveBeenCalledWith(pointLayerId, null);
    expect(setSlot).not.toHaveBeenCalledWith(pointLayerId, 'top');
    expect(setPaintProperty).toHaveBeenCalledWith(pointLayerId, 'circle-emissive-strength', 1);
    expect(setPaintProperty).toHaveBeenCalledWith(pointLayerId, 'circle-occlusion-opacity', 0);
    expect(setPaintProperty).toHaveBeenCalledWith(glowLayerId, 'circle-occlusion-opacity', 1);
  });

  it('does not apply Mapbox-only 3D properties to MapLibre maps', () => {
    const badgeIconId = `${pointLayerId}-badge-icon`;
    const layers = new Set([glowLayerId, pointLayerId, badgeIconId]);
    const setPaintProperty = vi.fn();
    const setLayoutProperty = vi.fn();
    const map = {
      getCanvas: () => ({ className: 'maplibregl-canvas' }),
      getTerrain: () => ({ source: 'dem' }),
      getLayer: (id: string) => {
        if (!layers.has(id)) return null;
        return { id, type: id === badgeIconId ? 'symbol' : 'circle' };
      },
      setPaintProperty,
      setLayoutProperty,
      setSlot: vi.fn(),
    };

    syncSharedPointLayersFor3dSurface(map as never, ids);

    expect(setPaintProperty).toHaveBeenCalledWith(
      pointLayerId,
      'circle-pitch-alignment',
      'viewport',
    );
    expect(setPaintProperty.mock.calls.map((call) => call[1])).not.toContain(
      'circle-emissive-strength',
    );
    expect(setPaintProperty.mock.calls.map((call) => call[1])).not.toContain(
      'circle-occlusion-opacity',
    );
    expect(setPaintProperty.mock.calls.map((call) => call[1])).not.toContain(
      'icon-occlusion-opacity',
    );
    expect(setLayoutProperty).not.toHaveBeenCalledWith(
      badgeIconId,
      'symbol-z-elevate',
      expect.anything(),
    );
  });

  it('syncSharedPointLayersFor3dSurface reverts emissive on flat map and heals on terrain', () => {
    const layers = new Set([glowLayerId, pointLayerId]);
    const setPaintProperty = vi.fn();
    const setSlot = vi.fn();
    const baseMap = {
      getLayer: (id: string) => (layers.has(id) ? { id, type: 'circle' } : null),
      setPaintProperty,
      setLayoutProperty: vi.fn(),
      setSlot,
    };

    syncSharedPointLayersFor3dSurface(
      { ...baseMap, getTerrain: () => null, getLayer: baseMap.getLayer } as never,
      ids,
    );
    expect(setPaintProperty).toHaveBeenCalledWith(
      pointLayerId,
      'circle-emissive-strength',
      1,
    );
    expect(setSlot).toHaveBeenCalledWith(pointLayerId, null);
    expect(setSlot).not.toHaveBeenCalledWith(pointLayerId, 'top');
    expect(setPaintProperty).toHaveBeenCalledWith(
      pointLayerId,
      'circle-occlusion-opacity',
      SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY,
    );
    expect(setPaintProperty).toHaveBeenCalledWith(glowLayerId, 'circle-occlusion-opacity', 1);
    expect(setPaintProperty).not.toHaveBeenCalledWith(
      pointLayerId,
      'circle-emissive-strength',
      0,
    );

    setPaintProperty.mockClear();
    setSlot.mockClear();
    syncSharedPointLayersFor3dSurface(
      {
        ...baseMap,
        getTerrain: () => ({ source: 'dem' }),
      } as never,
      ids,
    );
    expect(setPaintProperty).toHaveBeenCalledWith(pointLayerId, 'circle-emissive-strength', 1);
    expect(setSlot).toHaveBeenCalledWith(pointLayerId, 'top');
    expect(setSlot).not.toHaveBeenCalledWith(glowLayerId, 'top');
    expect(setPaintProperty).toHaveBeenCalledWith(glowLayerId, 'circle-occlusion-opacity', 0);
    expect(setPaintProperty).not.toHaveBeenCalledWith(glowLayerId, 'circle-emissive-strength', 1);
  });
});