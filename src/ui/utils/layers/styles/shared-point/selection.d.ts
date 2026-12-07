/** Selection state, lookups, and setters. */
import type { MapInstance } from '../../../../providers/types';
import { extractPointLngLat } from './geojson';
/** Property order for resolving feature ids on shared point layers. */
export declare const DEFAULT_SHARED_POINT_ID_PROPERTIES: string[];
export { extractPointLngLat };
export declare function resolveSharedPointRingColor(properties: Record<string, unknown> | null | undefined, fallbackColor: string): string;
/** Prefer annotated `_colorHover`, else lighten the resting ring toward white. */
export declare function resolveSharedPointHoverRingColor(properties: Record<string, unknown> | null | undefined, fallbackColor: string, lightenAmount?: number): string;
export declare function lookupSharedPointCoords(map: MapInstance, sourceId: string, featureId: string, idProperties?: string[]): {
    lng: number;
    lat: number;
} | null;
export declare function lookupSharedPointProperties(map: MapInstance, sourceId: string, featureId: string, idProperties?: string[]): Record<string, unknown> | null;
export declare function resolveSharedPointSelectionLngLat(map: MapInstance, sourceId: string, featureId: string | null, eventGeometry: unknown, clickLngLat?: {
    lng: number;
    lat: number;
} | null, idProperties?: string[]): {
    lng: number;
    lat: number;
} | null;
/**
 * Update the selection ring for shared point layers.
 * Sets the dedicated selection source to a single Point feature at the given
 * coordinates, or clears it when coordinates is null.
 *
 * @param map - Map instance
 * @param sourceId - The base source ID used when creating the shared point layers
 * @param coordinates - Selected point coordinates, or null to clear
 */
export declare function updateSharedPointSelection(map: MapInstance, sourceId: string, selection: {
    lngLat: {
        lng: number;
        lat: number;
    };
    properties?: Record<string, unknown>;
    /** Feature id for hit-testing / getFeatureId on selection badge layers. */
    featureId?: string | null;
    /** Property key mirrored onto the selection feature (e.g. `venueId`). */
    promoteId?: string;
} | null): void;
export interface SharedPointSelectionState {
    featureId: string | null;
    lngLat: {
        lng: number;
        lat: number;
    } | null;
}
export interface SetSharedPointSelectionOptions {
    idProperties?: string[];
    /** Point layer id — used to keep the ring above the dot. */
    pointLayerId?: string;
    /** Glow layer id — filtered with the point when a grounded selection badge lands. */
    glowLayerId?: string;
    /** Feature property used as promoteId / filter key (e.g. `venueId`). */
    promoteId?: string;
    /** Ring stroke color when the selection layer must be mounted lazily. */
    selectionRingColor?: string;
    /** Point outline width (px) for ring radius math when mounting lazily. */
    selectionPointStrokeWidth?: number | unknown[];
    /**
     * Floating-badge active state: grounded badge only — keep the halo layer
     * mounted for the selection source, but never restore its stroke.
     */
    selectionGroundBadge?: boolean;
    /** Fallback ring color for grounded selection badge layers. */
    selectionGroundBadgeFallbackColor?: string;
    /** When set with dispatchEvent, fires ws-shared-point-selected on this element. */
    mapElement?: HTMLElement | null;
    dispatchEvent?: boolean;
}
export declare function getSharedPointSelection(map: MapInstance, sourceId: string): SharedPointSelectionState | null;
export declare function clearSharedPointSelection(map: MapInstance, sourceId: string, options?: SetSharedPointSelectionOptions): void;
/**
 * Move the shared-point selection ring and track the selected feature id.
 * Prefer ws-map.setSelectedPoint() from app code; this is used internally on click.
 */
export declare function setSharedPointSelection(map: MapInstance, sourceId: string, selection: {
    featureId: string | null;
    lngLat?: {
        lng: number;
        lat: number;
    } | null;
    properties?: Record<string, unknown> | null;
}, options?: SetSharedPointSelectionOptions): void;
export declare function clearSharedPointHoverOverlay(map: MapInstance, sourceId: string): void;
/** Ring color for a feature that is no longer selected — never a hover/selected `_color` patch. */
export declare function resolveSharedPointRestingRingColorForDeselect(properties: Record<string, unknown> | null | undefined, fallbackColor: string): string;
/** Reset one deselected pin's `_color` on the main GeoJSON source after selection moves. */
export declare function restoreSharedPointFeatureRestingRingColor(map: MapInstance, sourceId: string, featureId: string, idProperties: string[], fallbackColor: string): void;
/** Patch one feature's ring `_color` in the main GeoJSON source (in-place hover lighten). */
export declare function patchSharedPointFeatureRingColor(map: MapInstance, sourceId: string, featureId: string, ringColor: string, idProperties: string[], options?: {
    restingColor?: string;
}): void;
