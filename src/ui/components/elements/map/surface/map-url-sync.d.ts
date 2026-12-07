/**
 * Map URL hash sync (Single Responsibility: parse and apply #map=zoom/lat/lng/pitch/bearing)
 */
export interface UrlHashState {
    zoom: number;
    lat: number;
    lng: number;
    pitch: number;
    bearing: number;
}
export declare function parseGeohashUrlHash(hash: string, defaultZoom?: number): (UrlHashState & {
    geohash: string;
}) | null;
export declare function buildHashFromGeohash(geohash: string, state: Omit<UrlHashState, "lat" | "lng">): string;
/** Clamp zoom to optional ws-map min-zoom / max-zoom navigation limits. */
export declare function clampMapZoom(zoom: number, limits?: {
    minZoom?: number;
    maxZoom?: number;
}): number;
/**
 * Parse map state from URL hash. Format: #map=zoom/lat/lng[/pitch][/bearing]
 */
export declare function parseUrlHashState(): UrlHashState | null;
/**
 * Build hash string from state (only include pitch/bearing if non-zero).
 */
export declare function buildHashFromState(state: UrlHashState): string;
/**
 * Apply state to map via jumpTo. Map must have jumpTo(center, zoom, pitch, bearing).
 */
export declare function applyStateToMap(map: {
    jumpTo?: (opts: {
        center: [number, number];
        zoom: number;
        pitch?: number;
        bearing?: number;
    }) => void;
}, state: UrlHashState): void;
/**
 * Strip pitch/bearing from #map= hash (flat maps when terrain is off).
 */
export declare function sanitizeMapHashFlatView(options?: {
    terrainEnabled?: boolean;
    onFlattened?: (detail: {
        hadPitch: number;
        hadBearing: number;
    }) => void;
}): void;
type MapMoveendLike = {
    on?: (event: string, handler: () => void) => void;
    off?: (event: string, handler: () => void) => void;
    getCenter?: () => {
        lat: number;
        lng: number;
    };
    getZoom?: () => number;
    getPitch?: () => number;
    getBearing?: () => number;
};
export type MapUrlSyncHandle = {
    unbind: () => void;
};
/**
 * Debounced moveend → #map= hash sync (app-side; complements ws-map sync-url).
 */
export declare function bindMapMoveendUrlSync(map: MapMoveendLike | null | undefined, options?: {
    debounceMs?: number;
    includePitchBearing?: boolean;
}): MapUrlSyncHandle;
export {};
