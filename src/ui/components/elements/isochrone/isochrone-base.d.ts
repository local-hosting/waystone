/**
 * Waystone Isochrone Component
 *
 * Displays isochrone (travel time) polygons on the map
 * Supports both smooth polygon rendering and H3 hexagon rendering
 *
 * Usage:
 * <gk-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving"></gk-isochrone>
 * <gk-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving" render="h3" h3-resolution="7"></gk-isochrone>
 */
import { MapChildElement } from '../../map-child-element';
export interface IsochroneOptions {
    lat: number;
    lng: number;
    time: number;
    mode?: 'driving' | 'walking' | 'cycling';
    color?: string;
    opacity?: number;
    strokeColor?: string;
    strokeWidth?: number;
    /** Pre-computed isochrone data (GeoJSON FeatureCollection) - skips API fetch when provided */
    data?: GeoJSON.FeatureCollection;
}
export declare class IsochroneBase extends MapChildElement {
    static observedAttributes: string[];
    protected sourceId: string | null;
    protected lineLayerId: string | null;
    protected fillLayerId: string | null;
    protected currentCacheKey: string | null;
    protected intersectionObserver: IntersectionObserver | null;
    protected isElementVisible: boolean | null;
    /** H3: tessellation applied for current fetch (see `prepareIsochroneDisplayData`). */
    protected hasUpgradedResolution: boolean;
    protected mapInteractionListeners: Array<() => void>;
    protected upgradeDebounceTimer: number | null;
    protected pendingUpgrade: boolean;
    protected readonly UPGRADE_DEBOUNCE_MS = 500;
    protected readonly MIN_ZOOM_FOR_UPGRADE = 8;
    constructor();
    protected onMapReady(): Promise<void>;
    /** Re-add isochrone layers after map style change only when overlays were dropped. */
    protected onStyleLoad(): void;
    protected hoverCleanup: (() => void) | null;
    /**
     * Setup hover handlers on the fill layer so consumers receive
     * `gk-isochrone-hover` / `gk-isochrone-hover-end` events.
     */
    protected setupHoverHandlers(): void;
    protected cleanupHoverHandlers(): void;
    /**
     * Setup listeners for map interactions (zoom, pan, etc.) to upgrade resolution
     * Uses debouncing and zoom-level checks to optimize performance
     */
    protected setupMapInteractionListeners(): void;
    /**
     * Clean up map interaction listeners
     */
    protected cleanupMapInteractionListeners(): void;
    /**
     * Setup IntersectionObserver to track element visibility
     * Only fetches isochrone data when element is actually visible
     */
    protected setupVisibilityObserver(): void;
    connectedCallback(): Promise<void>;
    /**
     * Determine which layer to insert isochrone layers before.
     * 1) Consumer-provided `before-layer` attribute (explicit ordering).
     * 2) First circle layer in the style (generic fallback).
     */
    protected findBeforeLayer(): string | undefined;
}
