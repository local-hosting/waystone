import type { WsMapElement } from '../shared/types';

/** Keep ws-map map-style attribute in sync with a style id/url getter. */
export function createWsMapStyle(getMapElement: () => WsMapElement | null, getStyle: () => string) {
  return {
    sync() {
      const style = getStyle();
      getMapElement()?.setAttribute?.('map-style', style);
    },
  };
}
