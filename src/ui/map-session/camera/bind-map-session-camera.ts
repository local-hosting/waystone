import {
  applyMapCamera,
  readMapCamera,
  type CameraMap,
  type MapCamera,
} from '@local-hosting/waystone/core/camera';
import { readViewportBounds, type ViewportBounds } from '@local-hosting/waystone/core/viewport';
import type { MapSession, MapSessionView } from '@local-hosting/waystone/core/map-session';
import { repaintMapAfterCameraJump } from './repaint-map-after-camera-jump';

export type MapSessionCameraMap = CameraMap & {
  on?: (event: string, handler: () => void) => void;
  off?: (event: string, handler: () => void) => void;
  resize?: () => void;
  triggerRepaint?: () => void;
  setBearing?: (bearing: number) => void;
  setPitch?: (pitch: number) => void;
  getBounds?: () => unknown;
};

export function createMapSessionCameraView(map: MapSessionCameraMap): Pick<
  MapSessionView,
  'applyCamera' | 'readCamera' | 'readViewport'
> {
  return {
    applyCamera(camera: MapCamera, options?: { immediate?: boolean }) {
      applyMapCamera(map, camera, { immediate: options?.immediate });
      if (options?.immediate) repaintMapAfterCameraJump(map);
    },
    readCamera: () => readMapCamera(map),
    readViewport: () => readViewportBounds(map),
  };
}

export function bindMapSessionCamera(
  session: MapSession,
  map: MapSessionCameraMap,
): () => void {
  const onMoveEnd = (): void => {
    const camera = readMapCamera(map);
    if (!camera) return;
    const viewport: ViewportBounds | null = readViewportBounds(map);
    void session.dispatch({ type: 'camera.sync', camera, viewport });
  };

  map.on?.('moveend', onMoveEnd);
  return () => {
    map.off?.('moveend', onMoveEnd);
  };
}
