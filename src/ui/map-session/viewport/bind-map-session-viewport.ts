import { readViewportBounds } from '@local-hosting/waystone/core/viewport';
import type { MapSession } from '@local-hosting/waystone/core/map-session';
import type { MapSessionCameraMap } from '../camera/bind-map-session-camera';

export function bindMapSessionViewport(
  session: MapSession,
  map: MapSessionCameraMap,
): () => void {
  const onMoveEnd = (): void => {
    void session.dispatch({
      type: 'viewport.set',
      viewport: readViewportBounds(map),
    });
  };
  map.on?.('moveend', onMoveEnd);
  onMoveEnd();
  return () => {
    map.off?.('moveend', onMoveEnd);
  };
}
