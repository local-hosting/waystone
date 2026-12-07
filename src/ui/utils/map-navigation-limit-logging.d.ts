/** Plain message prefix — pino shows `[ws-map]` from the scoped logger when wired. */
export declare const MAP_NAV_LIMIT_LOG_PREFIX = "";
export type MapBoundsEdges = {
    west: number;
    south: number;
    east: number;
    north: number;
};
export type MapNavigationLimitLogHost = {
    getCanvas?: () => HTMLCanvasElement;
    getZoom?: () => number;
    getMinZoom?: () => number;
    getMaxZoom?: () => number;
    getCenter?: () => {
        lng: number;
        lat: number;
    };
    getMaxBounds?: () => unknown;
};
export type BindMapNavigationProhibitedLoggingOptions = {
    enabled?: boolean;
    throttleMs?: number;
    log?: (...args: unknown[]) => void;
    zoomEpsilon?: number;
    lngLatEpsilon?: number;
};
export declare function wheelRequestsZoomOut(deltaY: number): boolean;
export declare function wheelRequestsZoomIn(deltaY: number): boolean;
export declare function wheelGestureIsPrimarilyZoom(deltaX: number, deltaY: number): boolean;
export declare function zoomOutWasBlocked(zoomBefore: number, zoomAfter: number, deltaY: number, zoomEpsilon?: number): boolean;
export declare function classifyBlockedZoomOut(zoom: number, navigationMinZoom: number, hasMaxBounds: boolean, zoomEpsilon?: number): 'minZoom' | 'maxBounds' | null;
export declare function prohibitedZoomOnWheelDelta(zoom: number, minZoom: number, maxZoom: number, deltaY: number, zoomEpsilon?: number): 'min' | 'max' | null;
export declare function readMapNavigationZoom(map: MapNavigationLimitLogHost): number | null;
export declare function readMapMaxBoundsEdges(getMaxBounds?: () => unknown): MapBoundsEdges | null;
export declare function edgesAtPanLimit(center: {
    lng: number;
    lat: number;
}, bounds: MapBoundsEdges, epsilon?: number): {
    west: boolean;
    east: boolean;
    south: boolean;
    north: boolean;
};
export declare function prohibitedPanOnWheelDelta(center: {
    lng: number;
    lat: number;
}, bounds: MapBoundsEdges, deltaX: number, deltaY: number, lngLatEpsilon?: number): Array<'west' | 'east' | 'south' | 'north'>;
/** Dev helper: log when scroll/pinch zoom or pan hits navigation limits. */
export declare function bindMapNavigationProhibitedLogging(map: MapNavigationLimitLogHost, options?: BindMapNavigationProhibitedLoggingOptions): () => void;
