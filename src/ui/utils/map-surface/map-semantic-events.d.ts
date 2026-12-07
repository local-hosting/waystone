/**
 * Semantic ws-map events from MapLibre (moveend, background click).
 */
type MapLike = {
    on?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
    off?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
    getBounds?: () => unknown;
    getContainer?: () => HTMLElement;
};
export type WsMapMoveEndDetail = {
    map: unknown;
    element: HTMLElement;
    bounds?: unknown;
};
export type WsMapClickDetail = {
    lngLat?: {
        lng: number;
        lat: number;
    };
    map: unknown;
    element: HTMLElement;
    originalEvent?: Event;
};
export type WsMapControlClickDetail = {
    action?: string;
    button: HTMLButtonElement;
    map: unknown;
    element: HTMLElement;
    originalEvent: Event;
};
/** Dispatch map camera, background click, and control button click semantic events. */
export declare function bindWsMapSemanticEvents(mapElement: HTMLElement, map: MapLike): () => void;
export {};
