import { describe, expect, it, vi } from 'vitest';
import fixtureData from './saved-map-camera-fixtures.json';
import { isMapViewDirty, type MapCamera } from '../../../utils/camera';
import {
  createSavedMapCamera,
  shouldApplySavedMapCameraRefresh,
} from '../../../utils/map-session';

const fixtures = fixtureData as unknown as {
  saved: MapCamera;
  cases: { name: string; live: MapCamera | null; dirty: boolean }[];
};

const initial: MapCamera = fixtures.saved;
const moved: MapCamera = { ...initial, center: [-73.6, 45.52], zoom: 14 };

function setup() {
  let live: MapCamera | null = { ...initial };
  let stored: MapCamera | null = { ...initial };
  let writable = true;
  const port = {
    loadCamera: vi.fn(() => stored),
    saveCamera: vi.fn((_id: string, camera: MapCamera): void | Promise<void> => {
      stored = camera;
    }),
    canSaveCamera: () => writable,
  };
  const applyCamera = vi.fn((camera: MapCamera) => {
    live = camera;
  });
  const controller = createSavedMapCamera({
    mapId: 'map',
    persist: port,
    readCamera: () => live,
    applyCamera,
    initialSavedCamera: initial,
  });
  return {
    controller,
    port,
    applyCamera,
    move: (camera: MapCamera) => {
      live = camera;
      controller.sync(camera);
    },
    setStored: (camera: MapCamera | null) => {
      stored = camera;
    },
    disableWrites: () => {
      writable = false;
    },
  };
}

describe('saved map camera', () => {
  it.each(fixtures.cases)('matches shared parity fixture: $name', ({ live, dirty }) => {
    expect(isMapViewDirty(live, fixtures.saved)).toBe(dirty);
  });

  it('saves only on request and commits after storage succeeds', async () => {
    const t = setup();
    t.move(moved);
    expect(t.port.saveCamera).not.toHaveBeenCalled();
    expect(t.controller.getState().viewDirty).toBe(true);

    let finish!: () => void;
    t.port.saveCamera.mockImplementationOnce(
      () => new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const saving = t.controller.save();
    expect(t.controller.getState()).toMatchObject({ savedCamera: initial, saving: true });
    finish();
    await saving;
    expect(t.controller.getState()).toMatchObject({ savedCamera: moved, viewDirty: false, saving: false });
  });

  it('keeps the previous saved camera when saving fails', async () => {
    const t = setup();
    t.move(moved);
    t.port.saveCamera.mockImplementationOnce(() => {
      throw new Error('write failed');
    });
    await expect(t.controller.save()).rejects.toThrow('write failed');
    expect(t.controller.getState()).toMatchObject({ savedCamera: initial, viewDirty: true, saving: false });
  });

  it('does not write when the host disallows saving', async () => {
    const t = setup();
    t.move(moved);
    t.disableWrites();
    await expect(t.controller.save()).resolves.toBeNull();
    expect(t.port.saveCamera).not.toHaveBeenCalled();
  });

  it('restores stored cameras and reverts unsaved movement', async () => {
    const t = setup();
    t.setStored(moved);
    await t.controller.restore();
    expect(t.applyCamera).toHaveBeenLastCalledWith(moved);
    t.move(initial);
    t.controller.revert();
    expect(t.applyCamera).toHaveBeenLastCalledWith(moved);
    expect(t.controller.getState().viewDirty).toBe(false);
  });

  it('ignores redundant external refreshes', () => {
    expect(shouldApplySavedMapCameraRefresh(initial, initial)).toBe(false);
    expect(shouldApplySavedMapCameraRefresh(moved, initial, { liveCamera: moved })).toBe(false);
    expect(shouldApplySavedMapCameraRefresh(moved, initial, { preserveSaved: true })).toBe(false);
    expect(shouldApplySavedMapCameraRefresh(moved, initial)).toBe(true);
    expect(shouldApplySavedMapCameraRefresh(null, initial)).toBe(false);
  });
});
