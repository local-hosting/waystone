/**
 * Map GPU / memory budget helpers.
 * Cap framebuffer DPR, lean create options, and soft-pause render on request.
 */
/** Cap canvas backing-store DPR (Retina 2–3× otherwise multiplies GPU memory). */
export declare const MAX_MAP_PIXEL_RATIO = 1.5;
/** Bound in-memory tile cache (MapLibre/Mapbox; null = dynamic/unbounded). */
export declare const DEFAULT_MAP_MAX_TILE_CACHE_SIZE = 50;
export type MapGpuCreateOptions = {
    antialias: false;
    preserveDrawingBuffer: false;
    fadeDuration: 0;
    maxTileCacheSize: number;
    crossSourceCollisions: false;
    localIdeographFontFamily: false;
    pixelRatio: number;
};
export type MapGpuPauseTarget = {
    _render?: (...args: unknown[]) => unknown;
    triggerRepaint?: (...args: unknown[]) => unknown;
    stop?: (...args: unknown[]) => unknown;
};
/** Clamp devicePixelRatio for MapLibre/Mapbox setPixelRatio / create options. */
export declare function resolveMapPixelRatio(devicePixelRatio: number): number;
/** Shared lean Map() options — less MSAA/tile/glyph work and a capped pixel ratio. */
export declare function mapGpuCreateOptions(devicePixelRatio?: number): MapGpuCreateOptions;
/**
 * Soft-pause GPU render without destroying the WebGL context.
 * Refcounted so pause reasons can nest; restores on final resume.
 */
export declare function setMapGpuPaused(map: MapGpuPauseTarget | null | undefined, paused: boolean): void;