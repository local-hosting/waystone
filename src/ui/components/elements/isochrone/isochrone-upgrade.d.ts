/**
 * Waystone Isochrone Component
 *
 * Displays isochrone (travel time) polygons on the map
 * Supports both smooth polygon rendering and H3 hexagon rendering
 *
 * Usage:
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving"></ws-isochrone>
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving" render="h3" h3-resolution="7"></ws-isochrone>
 */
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
import { IsochroneFetchRender } from './isochrone-fetch-render';
export declare class IsochroneUpgrade extends IsochroneFetchRender {
    protected cleanupExistingLayers(): void;
    /**
     * Full cleanup - remove layers AND clear all references
     * Used when element is being destroyed or map is unloaded
     */
    protected removeIsochrone(): void;
    /**
     * Apply upgraded GeoJSON to the source and dispatch event in the next frame.
     * Deferring avoids mutating the map during requestIdleCallback (MapTiler coalesceChanges).
     */
    protected applyUpgradedDataAndDispatch(source: unknown, upgradedData: GeoJSON.FeatureCollection, targetResolution: number): void;
    /**
     * Legacy deferred tessellation (when `shouldDeferH3PolygonBeforeTessellation()`).
     * Default path tessellates in `fetchAndRenderIsochrone` via `prepareIsochroneDisplayData`.
     */
    protected upgradeResolution(targetResolution: number): Promise<void>;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    protected toggleVisibility(): void;
    protected onMapUnload(): void;
    disconnectedCallback(): void;
}
