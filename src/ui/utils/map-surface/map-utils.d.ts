/**
 * Map Utilities
 *
 * Standalone utilities for working with raw MapInstance.
 * Use these when you only have a MapLibre map instance, not a MapElement reference.
 *
 * When you have a MapElement, prefer its instance methods instead:
 * - mapElement.updateSourceData(sourceId, data)
 * - mapElement.getSourceData(sourceId)
 * - mapElement.findFeatureById(sourceId, featureId, idProperties)
 * - mapElement.getFullFeatureProperties(sourceId, partialProperties, idProperties)
 * - mapElement.setLayerVisibility(layerId, visible)
 * - mapElement.setLayersVisibility(layerIds, visible)
 * - mapElement.setLayerFilter(layerId, filterExpression)
 * - mapElement.setSelectedPoint(sourceId, featureId, lngLat, idProperties)
 * - mapElement.getSelectedPoint(sourceId)
 * - mapElement.clearSelectedPoint(sourceId)
 * - mapElement.updateFeatureSelection(sourceId, selectedId, selectionProperty, idProperties) — legacy
 */
import type { MapInstance } from '../../providers/types';
import type { Feature } from '@local-hosting/waystone/core/types';
import { type MapGpuPauseTarget } from './map-gpu-budget';
export { DEFAULT_MAP_MAX_TILE_CACHE_SIZE, MAX_MAP_PIXEL_RATIO, bindMapDocumentVisibilityGpu, mapGpuCreateOptions, resolveMapPixelRatio, setMapGpuPaused, } from './map-gpu-budget';
export type { MapGpuCreateOptions, MapGpuPauseTarget } from './map-gpu-budget';
/**
 * Get map instance from a ws-map element
 * @param element The ws-map element
 * @returns The map instance or null if not available
 */
export declare function getMapInstance(element: HTMLElement | null): MapInstance | null;
/**
 * Find ws-map element in DOM tree starting from given element
 * Traverses up the DOM tree to find the nearest parent ws-map element.
 *
 * @param element Starting element to search from
 * @returns The ws-map element or null if not found
 */
export declare function findMapElement(element: HTMLElement | null): HTMLElement | null;
/**
 * Find ws-map element from a MapInstance
 * Uses the map container to locate the parent ws-map element.
 *
 * @param map MapInstance to find element for
 * @returns The ws-map element or null if not found
 */
export declare function findMapElementFromInstance(map: MapInstance | null): HTMLElement | null;
/**
 * Get map instance from element or find parent map element first
 * Convenience function that combines findMapElement() and getMapInstance()
 *
 * @param element Element to start from (can be any element, not just ws-map)
 * @returns The map instance or null if not available
 */
export declare function getMapInstanceFromElement(element: HTMLElement | null): MapInstance | null;
/** ws-map-ready detail shape (element = ws-map, map = MapLibre instance) */
export interface WsMapReadyDetail {
    map?: MapInstance;
    element?: HTMLElement;
}
/**
 * Run a handler when ws-map-ready fires and the event target is inside the given container.
 * Use when you have multiple maps (e.g. in a collection) and only want to react to maps in your subtree.
 *
 * @param container - Parent element (e.g. grid or hero node)
 * @param handler - Called with (mapElement, mapInstance) when a map in container becomes ready
 * @returns Unsubscribe function
 */
export declare function onMapReadyInContainer(container: HTMLElement | null, handler: (mapElement: HTMLElement, mapInstance: MapInstance | null) => void | Promise<void>): () => void;
/**
 * Run a handler when a map is unloaded and the event target is inside the given container.
 *
 * @param container - Parent element
 * @param handler - Called with (mapElement, mapInstance) when a map in container unloads
 * @returns Unsubscribe function
 */
export declare function onMapUnloadInContainer(container: HTMLElement | null, handler: (mapElement: HTMLElement, mapInstance: MapInstance | null) => void): () => void;
/**
 * Run a handler when ws-map-unfreeze fires and the event target is inside the given container.
 *
 * @param container - Parent element
 * @param handler - Called with (mapElement, mapInstance) when a map in container unfreezes
 * @returns Unsubscribe function
 */
export declare function onMapUnfreezeInContainer(container: HTMLElement | null, handler: (mapElement: HTMLElement, mapInstance: MapInstance | null) => void | Promise<void>): () => void;
export declare function waitForMapStyleLoaded(map: MapInstance | null, timeoutMs?: number): Promise<void>;
/**
 * Check if map style is loaded
 * @param map - MapInstance
 * @returns true if style is loaded, false otherwise
 */
export declare function isMapStyleLoaded(map: MapInstance | null): boolean;
/**
 * Check if a map instance is in a usable state.
 *
 * More defensive than `isMapStyleLoaded` — catches exceptions thrown by
 * destroyed/frozen map instances (e.g. after a component unmounts or a
 * map-collection pool recycles the element) and verifies `getStyle()`
 * returns a valid style object with sources.
 *
 * Use this as a guard before any map SDK call that could throw on a
 * stale reference.
 *
 * @param map - MapInstance (or null/undefined)
 * @returns true when the map can safely accept addLayer/setData/etc. calls
 *
 * @example
 * ```ts
 * if (!isMapUsable(map)) return;
 * map.addLayer(layerSpec);
 * ```
 */
export declare function isMapUsable(map: MapInstance | null | undefined): boolean;
/**
 * Whether a style layer exists — safe during style swap, freeze, or dev HMR restore
 * when MapLibre's getLayer can throw before the style object is attached.
 */
type MapWithGetLayer = {
    getLayer?: (id: string) => unknown;
};
export declare function mapHasLayer(map: MapWithGetLayer | null | undefined, layerId: string): boolean;
type ResizeTargetMap = {
    getContainer?: () => HTMLElement | null;
    getPixelRatio?: () => number;
    setPixelRatio?: (ratio: number) => void;
};
/**
 * Resolve the element whose layout size should gate map.resize().
 */
export declare function getMapResizeTarget(map: ResizeTargetMap | null | undefined, hostElement?: HTMLElement | null): HTMLElement | null;
/**
 * True when the map host/container has non-zero, visible layout.
 * MapTiler/MapLibre throw in transformMat4 when resize runs on hidden or 0×0 containers.
 */
export declare function hasRenderableMapSize(element: HTMLElement | null | undefined): boolean;
/**
 * Resize only when the map container is visible and has dimensions.
 * Returns true when resize ran without throwing.
 */
/** Match MapLibre canvas backing store to a capped devicePixelRatio (GPU memory budget). */
export declare function syncMapDevicePixelRatio(map: ResizeTargetMap | null | undefined): void;
export declare function safeResizeMap(map: (ResizeTargetMap & {
    resize?: () => void;
}) | null | undefined, hostElement?: HTMLElement | null): boolean;
type WrapMapResizeTarget = ResizeTargetMap & MapGpuPauseTarget & {
    resize?: (...args: unknown[]) => unknown;
    remove?: () => unknown;
    _onWindowResize?: (event?: Event) => void;
    _removed?: boolean;
    painter?: unknown;
};
/**
 * Guard MapTiler/MapLibre/Mapbox resize paths.
 * Call once immediately after map construction.
 *
 * Mapbox `Map._onWindowResize` does `this.resize(...)._update()`, so the
 * wrapped `resize` must return the map. Mapbox also `bindAll`s the handler
 * before `addEventListener`; replacing `_onWindowResize` without swapping
 * the window listeners leaves a stale listener that `remove()` cannot detach.
 */
export declare function wrapMapResize(map: WrapMapResizeTarget | null | undefined): void;
/**
 * Safely update GeoJSON source data on a raw MapInstance.
 *
 * This is the standalone equivalent of `MapElement.updateSourceData()`.
 * Use it when you only have a MapInstance reference (not a ws-map element).
 *
 * Guards against:
 * - Missing source (returns false)
 * - Source without `setData` method (returns false)
 * - Exceptions from destroyed maps (returns false)
 *
 * @param map      - MapInstance to update
 * @param sourceId - GeoJSON source ID
 * @param data     - New GeoJSON data to set
 * @returns true if the update succeeded, false otherwise
 *
 * @example
 * ```ts
 * const ok = updateSourceData(map, 'points', featureCollection);
 * if (!ok) console.warn('Source update failed');
 * ```
 */
export declare function updateSourceData(map: MapInstance | null | undefined, sourceId: string, data: unknown): boolean;
/**
 * Set up cursor pointer handling for map layers
 *
 * @param map - Map instance
 * @param layerIds - Single layer ID or array of layer IDs to attach cursor handlers to
 * @param cursor - Cursor style (default: 'pointer')
 * @returns Cleanup function to remove event listeners, or null if setup failed
 *
 * @example
 * ```ts
 * const cleanup = setupLayerCursor(map, 'point-layer');
 * // Later: cleanup?.();
 * ```
 */
export declare function setupLayerCursor(map: MapInstance | null | undefined, layerIds: string | string[], cursor?: string): (() => void) | null;
export interface IsochronePrefetchOptions {
    /** Travel time in minutes */
    time: number;
    /** Travel mode */
    mode: 'driving' | 'walking' | 'cycling';
    /** Debounce delay in ms (default: 200) */
    debounceMs?: number;
    /** Enable debug logging (default: false) */
    debug?: boolean;
}
/**
 * Set up isochrone prefetching on layer hover
 * Prefetches isochrone data when hovering over point features to improve click response time.
 * Automatically checks cache to avoid redundant API calls.
 *
 * @param map - Map instance
 * @param layerId - Layer ID to attach hover handlers to
 * @param options - Prefetch options (time, mode, debounce)
 * @returns Cleanup function to remove event listeners, or null if setup failed
 *
 * @example
 * ```ts
 * const cleanup = setupIsochronePrefetch(map, 'point-layer', {
 *   time: 15,
 *   mode: 'driving',
 * });
 * ```
 */
export declare function setupIsochronePrefetch(map: MapInstance | null | undefined, layerId: string, options: IsochronePrefetchOptions): (() => void) | null;
import { type PopupContentOptions } from '../../components/elements/popup/popup';
export interface LayerClickPopupOptions {
    /** Source ID to get full feature properties from */
    sourceId: string;
    /** Property names to check for feature ID (default: ['id', 'slug']) */
    idProperties?: string[];
    /** Build popup content from feature properties */
    buildContent: (properties: Record<string, unknown>, feature: Feature) => PopupContentOptions | null;
    /** Called when a feature is clicked, before popup is shown */
    onFeatureClick?: (feature: Feature, coordinates: {
        lng: number;
        lat: number;
    }) => void;
    /** Called after popup is opened */
    onPopupOpen?: (popup: unknown) => void;
    /** Called when popup is closed */
    onPopupClose?: () => void;
    /** Show close button on popup (default: true) */
    closeButton?: boolean;
}
/**
 * Set up click-to-popup behavior for a map layer
 * Handles the common pattern of clicking a feature to show a popup.
 *
 * This utility handles boilerplate:
 * - Feature extraction from click event
 * - Full properties lookup from source (via MapElement)
 * - Closing existing popups
 * - Building and showing popup via user-provided function
 *
 * For app-specific behavior (selection state, cross-map coordination),
 * use the callbacks or wrap this utility.
 *
 * @param map - Map instance
 * @param layerId - Layer ID to attach click handler to
 * @param options - Configuration options
 * @returns Cleanup function to remove event listener, or null if setup failed
 *
 * @example
 * ```ts
 * const cleanup = setupLayerClickPopup(map, 'point-layer', {
 *   sourceId: 'points',
 *   buildContent: (props) => ({
 *     headline: props.name as string,
 *     subhead: `${props.city}, ${props.state}`,
 *     tags: [props.market as string],
 *   }),
 *   onFeatureClick: (feature, coords) => {
 *     // Update selection state, emit events, etc.
 *   },
 * });
 * ```
 */
export declare function setupLayerClickPopup(map: MapInstance | null | undefined, layerId: string, options: LayerClickPopupOptions): (() => void) | null;
