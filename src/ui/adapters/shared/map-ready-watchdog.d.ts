import type { WsMapElement } from './types';
export type MapReadyWatchdogOptions = {
    maxMs?: number;
    canvasReadyMs?: number;
    pollMs?: number;
    isCancelled?: () => boolean;
    isAlreadyHandled?: () => boolean;
    onReady: (detail: {
        element: WsMapElement;
        map: unknown;
    }) => void | Promise<void>;
    onTimeout?: (detail: {
        element: WsMapElement;
        map: unknown | null;
    }) => void;
    onForceReady?: (detail: {
        element: WsMapElement;
        map: unknown;
        styleLoaded: boolean;
        hasCanvas: boolean;
        elapsedMs: number;
    }) => void;
};
/** Poll until style/canvas ready when ws-map-ready never fires. */
export declare function scheduleMapReadyWatchdog(element: WsMapElement, options: MapReadyWatchdogOptions): () => void;
/** Force ready when ws-map-stuck fires but canvas/style are already loaded. */
export declare function tryForceWsMapReady(element: WsMapElement, onReady: (detail: {
    element: WsMapElement;
    map: unknown;
}) => void | Promise<void>): boolean;
