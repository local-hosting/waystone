/**
 * Semantic ws-map events from MapLibre (moveend, background click).
 */
type MapLike = {
    on?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
    off?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
    getBounds?: () => unknown;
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
/** Dispatch ws-map-moveend and ws-map-click from a MapLibre map instance. */
export declare function bindWsMapSemanticEvents(mapElement: HTMLElement, map: MapLike): () => void;
export {};
