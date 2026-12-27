/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createSavedMapCamera } from '@local-hosting/waystone/core/map-session';
import type { MapCamera } from '../../../../core/utils/camera';
import '../../../components/controls/actions-control';
import type { ActionsControlElement } from '../../../components/controls/actions-control';

const initial: MapCamera = { center: [-73.5673, 45.5017], zoom: 12, pitch: 0, bearing: 0 };
const moved: MapCamera = { ...initial, center: [-73.6, 45.52], zoom: 14 };

function mountActionsControl() {
  const container = document.createElement('div');
  const map = {
    _transform: {},
    addControl(control: { onAdd: (map: unknown) => HTMLElement }) {
      container.append(control.onAdd(map));
    },
    removeControl(control: { onRemove: () => void }) {
      control.onRemove();
    },
    isStyleLoaded: () => true,
    getStyle: () => ({}),
    loaded: () => true,
    on() {},
    off() {},
    once() {},
    getCanvas: () => document.createElement('canvas'),
  };
  const mapElement = document.createElement('ws-map') as HTMLElement & { getMap: () => typeof map };
  mapElement.getMap = () => map;
  const control = document.createElement('ws-control-actions') as ActionsControlElement;
  mapElement.append(control);
  document.body.append(mapElement, container);
  return { control, container, mapElement };
}

describe('ws-control-actions saved camera', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('shows Save map position only after the bound camera moves', async () => {
    let live: MapCamera | null = { ...initial };
    let stored: MapCamera | null = { ...initial };
    const controller = createSavedMapCamera({
      mapId: 'map',
      persist: {
        loadCamera: () => stored,
        saveCamera: (_id, camera) => {
          stored = camera;
        },
      },
      readCamera: () => live,
      initialSavedCamera: initial,
    });
    const { control, container } = mountActionsControl();
    control.savedCamera = controller;
    await expect.poll(() => container.querySelector('.maplibregl-ctrl-group')).toBeTruthy();

    expect(container.querySelector('[data-action-id="save"]')).toBeNull();

    live = moved;
    controller.sync(moved);
    await expect.poll(() => container.querySelector('[data-action-id="save"]')).toBeInstanceOf(HTMLButtonElement);

    container.querySelector<HTMLButtonElement>('[data-action-id="save"]')?.click();
    await expect.poll(() => stored).toMatchObject({ center: moved.center, zoom: moved.zoom });
    expect(container.querySelector('[data-action-id="save"]')).toBeNull();
  });
});
