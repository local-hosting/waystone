/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import type { PointElement } from '../point/point';
import type { PolygonElement } from '../polygon';
import { type IsochroneElement } from '../isochrone/isochrone';
import { MapPublicQuery } from './map-public-query';
export declare class MapChildrenTrack extends MapPublicQuery {
    protected _initializeChildTracking(): void;
    /**
     * Clean up child tracking observer
     */
    protected _cleanupChildTracking(): void;
    /**
     * Track a child element by its tag name
     */
    protected _trackChild(element: HTMLElement): void;
    /**
     * Untrack a child element
     */
    protected _untrackChild(element: HTMLElement): void;
    /**
     * Get all child elements of a specific type
     */
    protected _getChildrenByTag(tagName: string): HTMLElement[];
    /**
     * Get all point elements
     * @param filter - Optional filter criteria
     */
    getPoints(filter?: {
        visible?: boolean;
        id?: string;
    }): PointElement[];
    /** Get all point elements (no filter). */
    getAllPoints(): PointElement[];
    /** Get one point by point-id attribute, or undefined if not found. */
    getOnePoint(id: string): PointElement | undefined;
    /**
     * Get all polygon elements
     * @param filter - Optional filter criteria
     */
    getPolygons(filter?: {
        visible?: boolean;
        dataAttribute?: {
            key: string;
            value: string;
        };
    }): PolygonElement[];
    /** Get all polygon elements (no filter). */
    getAllPolygons(): PolygonElement[];
    /** Get one polygon matching dataAttribute, or undefined if not found. */
    getOnePolygon(dataAttribute: {
        key: string;
        value: string;
    }): PolygonElement | undefined;
    /**
     * Get all isochrone elements
     * @param filter - Optional filter criteria
     */
    getIsochrones(filter?: {
        visible?: boolean;
        selection?: boolean;
        dataAttribute?: {
            key: string;
            value: string;
        };
    }): IsochroneElement[];
    /** Get all isochrone elements (no filter). */
    getAllIsochrones(): IsochroneElement[];
    /** Get one isochrone matching filter, or undefined if not found. */
    getOneIsochrone(filter: {
        visible?: boolean;
        selection?: boolean;
        dataAttribute?: {
            key: string;
            value: string;
        };
    }): IsochroneElement | undefined;
    /**
     * Remove all isochrones matching filter criteria
     * @param filter - Optional filter criteria
     */
    removeIsochrones(filter?: {
        selection?: boolean;
        visible?: boolean;
    }): void;
    /**
     * Check if map is currently populating data
     */
    isPopulating(): boolean;
    /**
     * Set whether map is currently populating
     */
    setPopulating(populating: boolean): void;
    /**
     * Pool management methods (for map-collection)
     */
    /**
     * Check if map is pool-managed
     */
    isPoolManaged(): boolean;
    /**
     * Set pool-managed state
     */
    setPoolManaged(managed: boolean): void;
    /**
     * Check if map is in pool
     */
    isInPool(): boolean;
    /**
     * Set pool state (in pool, pool index)
     */
    setPoolState(inPool: boolean, poolIndex?: number): void;
    /**
     * Get pool index
     */
    getPoolIndex(): number | null;
    /**
     * Ensure map has required attributes from parent collection
     */
    ensureAttributes(options: {
        apiKey?: string | null;
        accessToken?: string | null;
        provider?: string;
        mapStyle?: string | null;
        minZoom?: number | null;
        maxZoom?: number | null;
    }): void;
    /**
     * Check if map instance is rendering (has visible canvas)
     */
    isRendering(): boolean;
    /**
     * Check if map is still loading (style not yet loaded)
     */
    isLoading(): boolean;
}
