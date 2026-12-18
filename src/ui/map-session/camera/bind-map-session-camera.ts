import {
  applyMapCamera,
  readMapCamera,
  type CameraMap,
  type MapCamera,
  type MapCameraMotion,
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
  stop?: () => void;
};

export function createMapSessionCameraView(map: MapSessionCameraMap): Pick<
  MapSessionView,
  'applyCamera' | 'readCamera' | 'readViewport' | 'stopCamera'
> {
  return {
    stopCamera() {
      map.stop?.();
    },
    applyCamera(
      camera: MapCamera,
      options?: { immediate?: boolean; duration?: number; easing?: MapCameraMotion },
    ) {
      applyMapCamera(map, camera, {
        immediate: options?.immediate,
        duration: options?.duration,
        easing: options?.easing ? cameraMotionEasing(options.easing) : undefined,
      });
      if (options?.immediate) repaintMapAfterCameraJump(map);
    },
    readCamera: () => readMapCamera(map),
    readViewport: () => readViewportBounds(map),
  };
}

function cameraMotionEasing(easing: 'linear' | 'in' | 'out'): (time: number) => number {
  switch (easing) {
    case 'linear':
      return (time) => Math.min(1, Math.max(0, time));
    case 'in':
      return (time) => {
        const progress = Math.min(1, Math.max(0, time));
        return progress * progress * progress;
      };
    case 'out':
      return (time) => {
        const progress = Math.min(1, Math.max(0, time));
        return 1 - (1 - progress) ** 3;
      };
    default: {
      const unreachable: never = easing;
      return unreachable;
    }
  }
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
