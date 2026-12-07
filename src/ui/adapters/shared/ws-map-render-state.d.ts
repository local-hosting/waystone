import type { WsMapElement } from './types';
export declare function getWsMapInstance(element: WsMapElement | null | undefined): unknown;
/** True when map style loaded or canvas is present (ready watchdog / stuck recovery). */
export declare function isWsMapRenderable(element: WsMapElement, map: unknown): {
    styleLoaded: boolean;
    hasCanvas: boolean;
    ready: boolean;
};
