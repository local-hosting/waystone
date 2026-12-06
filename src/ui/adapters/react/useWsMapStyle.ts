import { useEffect } from 'react';
import type { WsMapElement } from '../shared/types';

/** Keep ws-map map-style attribute in sync with a style id/url. */
export function useWsMapStyle(
  mapElement: WsMapElement | null,
  mapStyle: string
): void {
  useEffect(() => {
    mapElement?.setAttribute?.('map-style', mapStyle);
  }, [mapElement, mapStyle]);
}
