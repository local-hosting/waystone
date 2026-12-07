/**
 * Generic Layer Styling Utilities
 *
 * Zoom-based interpolation expressions and layer creation patterns for MapLibre.
 * Use these utilities to create consistent, scalable point and glow layers.
 */
import type { MapInstance } from '../../../providers/types';
import type { SharedPointLayersConfig } from './types';
export declare function createSharedPointLayers(config: SharedPointLayersConfig): void;
export interface HoverLayerOptions {
    glowRadius: unknown[];
    glowColor: string | unknown[];
    glowBlur: number | unknown[];
    glowHoverOpacity?: number | unknown[];
    circleColor: string | unknown[];
    pointRadius: unknown;
    /** promoteId / primary feature id property (e.g. `venueId`). */
    promoteId?: string;
    /** Keep selection halo off when grounded floating-badge is active. */
    selectionGroundBadge?: boolean;
    selectionGroundBadgeFallbackColor?: string;
    /** App hover ring accent — patches `_color` so circle places match rounded resources. */
    hoverRingColor?: string;
    /** App selected ring accent — leave-restore while a marker stays active. */
    selectedRingColor?: string;
    selectionPointStrokeWidth?: number | unknown[];
    selectionRingColor?: string;
    /** Resting badge translate (floating-badge). Zoom expression or `[x, y]`. */
    floatTranslate?: [number, number] | unknown[];
    /** Hover badge translate — slightly higher so the ground shadow reads smaller. */
    hoverTranslate?: [number, number] | unknown[];
    /** Selected badge translate — restore target when leaving hover on a selected point. */
    selectedTranslate?: [number, number] | unknown[];
}
export { EMPTY_GEOJSON, type GeoJSONSourceWithSetData, extractPointLngLat, } from './shared-point/geojson';
/**
 * Create a dedicated source + layer for the selection ring.
 * Uses a single-feature source (0-1 features) so no data-driven expressions
 * are evaluated on all point features. Same pattern as hover layers.
 */
/**
 * Soft frosted disc behind unselected floating badges (MapLibre blur ≈ glass).
 * Drawn under outer-stroke / point; hidden with the resting stack when selected.
 */
export declare function setupSharedPointGlassLayer(map: MapInstance, sourceId: string, pointLayerId: string, options: {
    glassRadius: unknown;
    glassColor: string | unknown[];
    /** Zoomed-out glow color (key color); defaults to `glassColor`. */
    glowColor?: unknown;
    pointRadius?: unknown;
    ringWidth?: number | unknown[];
    glassOpacity?: number;
    glassBlur?: number;
    filter?: unknown[];
    pointTranslate?: [number, number] | unknown[];
}): void;
/**
 * Outer band: fill plugs the seam under the colored ring; circle-stroke draws the
 * smooth visible rim (filled-only outer edges look pixelated at large radii).
 * Drawn below the point layer.
 */
export declare function setupSharedPointOuterStrokeLayer(map: MapInstance, sourceId: string, pointLayerId: string, options: {
    pointRadius: unknown;
    coloredStrokeWidth: number | unknown[];
    outerStrokeWidth: number | unknown[];
    outerStrokeColor: string | unknown[];
    outerStrokeOpacity?: number;
    filter?: unknown[];
    pointTranslate?: [number, number] | unknown[];
}): void;
/** Shadow halo radius: slightly larger than the point for a raised look. */
export declare function getSelectionShadowRadiusFromPointRadius(pointRadius: unknown, pointStrokeWidth?: unknown): unknown;
/**
 * Floating-badge hover layers stay mounted (stack inventory) but hidden —
 * no glow / clone / ring-lighten chrome on hover.
 */
export declare function setupFloatingBadgeHoverBadgeLayers(map: MapInstance, sourceId: string, pointLayerId: string, options?: {
    fallbackColor?: string;
    colorProperty?: string;
    glowLayerId?: string;
}): void;
/**
 * Selection badge on the selection source (lifts above the map when selected).
 * Drawn above the selection shadow and below the selection ring.
 */
export declare function setupSelectionGroundBadgeLayers(map: MapInstance, sourceId: string, pointLayerId: string, options?: {
    fallbackColor?: string;
    colorProperty?: string;
}): void;
export declare function ensureSelectionRingOnTop(map: MapInstance, pointLayerId: string): void;
export declare function ensureSharedPointSelectionRingLayer(map: MapInstance, sourceId: string, pointLayerId: string, selectionRingColor: string, pointRadius?: unknown, pointStrokeWidth?: unknown, options?: {
    hideHalo?: boolean;
}): void;
/**
 * Attach (or refresh) hover/click handlers for shared point layers.
 * Safe to call after async layer mount — no-ops when the same hit layers are already wired.
 */
export declare function ensureSharedPointHoverLayers(map: MapInstance, sourceId: string, glowLayerId: string, pointLayerId: string, options?: HoverLayerOptions): void;
/**
 * Create WS point shared layers and return hover handlers that use a dedicated hover source+layer
 * (setData) instead of feature-state, avoiding MapTiler SDK "unknown feature value" errors on
 * vector tile sources. Attach the returned onMouseEnter/onMouseLeave to your glow and point
 * layer IDs (e.g. map.on('mouseenter', layerId, hover.onMouseEnter)).
 *
 * @param config - Same as SharedPointLayersConfig; promoteId is used to identify the hovered feature.
 * @returns Hover handlers to attach to the shared point layers (glowLayerId, pointLayerId).
 */
export * from './shared-point/sizing';
export * from './shared-point/badge-translate';
export * from './shared-point/selection';
