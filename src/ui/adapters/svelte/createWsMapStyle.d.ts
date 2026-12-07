import type { WsMapElement } from '../shared/types';
/** Keep ws-map map-style attribute in sync with a style id/url getter. */
export declare function createWsMapStyle(getMapElement: () => WsMapElement | null, getStyle: () => string): {
    sync(): void;
};
