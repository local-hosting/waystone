/**
 * ws-map shared point layer event wiring — framework-agnostic.
 */
export interface WsPointEventDetail {
    lngLat?: {
        lng: number;
        lat: number;
    };
    features?: Array<{
        id?: string | number;
        properties?: Record<string, unknown>;
        geometry?: {
            type?: string;
            coordinates?: number[];
        };
    }>;
    sourceId?: string;
    map?: unknown;
    /** ws-map element that dispatched the event (preferred for routing). */
    element?: HTMLElement;
}
/** `ws-map-click` that hit no shared-point marker. */
export interface WsBackgroundClickDetail {
    lngLat?: {
        lng: number;
        lat: number;
    };
    map?: unknown;
    element?: HTMLElement;
    originalEvent?: Event;
}
export interface WsPointEventHandlers {
    onClick?: (detail: WsPointEventDetail) => void | Promise<void>;
    /** Map clicked off every marker — e.g. clear the selection. */
    onBackgroundClick?: (detail: WsBackgroundClickDetail) => void;
    onHover?: (detail: WsPointEventDetail) => void;
    onHoverEnd?: (detail: WsPointEventDetail) => void;
    onFocus?: (event: Event) => void;
    onBlur?: (event: Event) => void;
}
/** True when the event belongs to this ws-map (element identity beats map ref). */
export declare function eventMatchesWsMap(detail: WsPointEventDetail, wsMap: HTMLElement | null | undefined): boolean;
/** Bind ws-point-* events on a ws-map element; returns teardown. */
export declare function bindWsPointLayerEvents(wsMap: HTMLElement, handlers: WsPointEventHandlers, options?: {
    mapInstance?: unknown;
    targetWsMap?: HTMLElement;
}): () => void;
export interface DebouncedHoverStateHandlers {
    onHover?: (payload: WsPointEventDetail, sourceId: string) => void;
    onHoverEnd?: () => void;
    hoverDebounceMs?: number;
}
/** Generic debounced hover state for shared point layers. */
export declare function createDebouncedHoverState(handlers?: DebouncedHoverStateHandlers): {
    onHover: (payload: WsPointEventDetail, sourceId: string) => void;
    onHoverEnd: () => void;
    cleanup: () => void;
};
