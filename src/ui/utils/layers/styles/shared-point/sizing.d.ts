import type { CircleStyleOptions } from '../types';
export declare const MAPTILER_POINT_RADIUS_ZOOM: Array<{
    zoom: number;
    value: number;
}>;
export declare function maptilerPointRadiusInterpolation(): unknown[];
export declare function resolveEffectivePointRadius(pointRadius: unknown | undefined, usedMapTilerHelper: boolean): unknown;
/** Ring radius derived from the point layer's circle-radius (static or data-driven). */
export declare function getSelectionRingRadiusFromPointRadius(pointRadius: unknown, pointStrokeWidth?: unknown): unknown;
export declare function getSelectionRingRadiusInterpolation(options?: CircleStyleOptions, pointStrokeWidth?: unknown): unknown[];
/**
 * Get zoom-based radius interpolation for shadow layers
 * Larger than point for drop shadow effect
 *
 * @param options - Style options (scale, exponent)
 * @returns MapLibre interpolation expression
 */
export declare function resolveSharedPointFeatureStateHoverPaint(useFeatureStateHover: boolean, glowRadius: unknown[], glowOpacity: number | unknown[], glowHoverOpacity: number | unknown[], circleOpacity: number | unknown[]): import("../../..").SharedPointFeatureStateHoverPaint | null;
/**
 * Create WS point shared layers: one source, glow layer, and point layer for many features.
 * Layers use feature-state (hover/selected) so apps can wire hover via createHoverStateHandlers
 * or createSharedPointLayersWithHover. This is the WS point pattern for many points from one source.
 */
/** Same SE cast as resting — selection must not jump to a different offset. */
export declare const DEFAULT_SELECTION_SHADOW_TRANSLATE: [number, number];
