/**
 * Process-wide WebGL map budget (Single Responsibility: live map count).
 * Kept free of map-utils so Vite HMR helpers can reconcile without loading providers.
 */
/** MapTiler/MapLibre may allocate more than one WebGL context per map instance. */
export declare const WEBGL_CONTEXTS_PER_MAP = 2;
/** Conservative per-page budget (Safari/WebKit is often ~8). */
export declare const WEBGL_CONTEXT_BUDGET = 8;
/** Max map instances allowed before the browser drops older WebGL contexts. */
export declare function getWebGLMapBudget(): number;
export declare function getLiveMapCount(): number;
export declare function registerLiveMap(): void;
export declare function unregisterLiveMap(): void;
/**
 * Re-sync the module counter with connected ws-map instances that still hold a map.
 * HMR / failed teardowns can leave liveMapCount high while the DOM has zero live maps,
 * which permanently blocks createMap behind "Loading map...".
 */
export declare function reconcileLiveMapCountFromDom(root?: ParentNode): number;
export declare function canCreateAnotherMap(): boolean;
/** Cap pool size so concurrent maps stay under typical WebGL limits. */
export declare function getMaxActiveMaps(requestedPoolSize: number): number;
