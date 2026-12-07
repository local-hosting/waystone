/**
 * Map Child Element
 *
 * Base class for elements that are children of a ws-map element
 * (points, polygons, markers, polylines, popups, isochrones, h3)
 *
 * Handles finding parent map and listening for map ready events
 */
import { BaseElement } from './base-element';
/**
 * Base class for elements that need a parent ws-map
 */
export declare class MapChildElement extends BaseElement {
    /**
     * Find the ws-map element from a map instance (static utility)
     * Traverses up from the map's container to find the parent ws-map element
     * Useful for static methods that need to find the map element from a map instance
     */
    static findMapElementFromInstance(map: any): HTMLElement | null;
    /**
     * Get UI provider from map element or fall back to global (static utility)
     * Useful for static methods that need to get the provider from a map instance
     */
    static getProviderFromMapInstance(map: any): any;
    private _mapReadyHandler;
    protected _mapUnloadHandler: (() => void) | null;
    private _styleLoadHandler;
    private _contextLostHandler;
    private _mapReadyParent;
    private _processedMapInstances;
    connectedCallback(): Promise<void>;
    /**
     * Check if map style is ready (synchronous check)
     * Returns true if style is ready, false otherwise
     */
    protected isMapStyleReady(): boolean;
    /**
     * Wait for map style to be ready before proceeding
     * Uses the map element's whenStyleReady method if available
     * Optimized to check if style is already loaded before waiting
     */
    protected waitForMapStyleReady(): Promise<void>;
    /**
     * Override onMapReady to add guard against duplicate calls
     */
    protected onMapReady(): Promise<void>;
    /**
     * Find parent ws-map element and initialize component
     * Handles map reinitialization by re-listening for ws-map-ready events
     */
    protected addToParentMap(): void;
    /**
     * Clean up map event listeners
     */
    private _cleanupMapListeners;
    disconnectedCallback(): void;
    /**
     * Called after `ws-map-style-load` (fallback when overlays were not preserved).
     * Override in subclasses; prefer no-op when source/layer still exist.
     */
    protected onStyleLoad(): void;
    /**
     * Override onMapUnload to clear processed map instances
     * This allows the element to be re-initialized if the map is recreated
     */
    protected onMapUnload(): void;
}
