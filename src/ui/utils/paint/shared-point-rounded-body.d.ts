import type { MapInstance } from '../../providers/types';
import type { ApplySharedPointPaintOptions } from './shared-point-paint';
import { SHARED_POINT_MARKER_SHAPE_PROPERTY } from '../markers/marker-shape';
/** SDF sprite id — tinted via `icon-color` on the rounded body symbol layer. */
export declare const WS_ROUNDED_RECT_MARKER_IMAGE_ID = "ws-marker-rounded-rect";
export declare function sharedPointRoundedBodyLayerId(pointLayerId: string): string;
export declare function sharedPointRoundedOuterLayerId(pointLayerId: string): string;
export declare function sharedPointRoundedRingLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionRoundedRingLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionRoundedBodyLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionRoundedOuterLayerId(pointLayerId: string): string;
export declare function sharedPointMapHasDrawableCanvas(map: MapInstance): boolean;
export declare function registerRoundedRectMarkerImage(map: MapInstance): boolean;
export declare function sharedPointRoundedBodyIconSizeExpression(pointRadius?: unknown): unknown[];
/** Colored ring band — matches circle `circle-stroke` outer edge. */
export declare function sharedPointRoundedRingIconSizeExpression(pointRadius?: unknown, coloredRingWidth?: number | unknown[]): unknown[];
/** Full badge disc radius — matches circle outer-stroke + white band sizing. */
export declare function sharedPointRoundedOuterIconSizeExpression(pointRadius?: unknown, coloredRingWidth?: number | unknown[], outerStrokeWidth?: number | unknown[]): unknown[];
export declare function sharedPointRoundedBodyIconColorExpression(fallbackColor: string, colorExpression?: unknown): unknown[];
/**
 * Resting rounded outer band — same feature-state light/dark outer as circles; hidden zoomed out.
 */
export declare function sharedPointRestingRoundedOuterColor(paint?: Pick<ApplySharedPointPaintOptions, 'outerStrokeColorExpression'>): unknown[];
export declare function applySharedPointRoundedRectChromePaint(map: MapInstance, pointLayerId: string, paint: Pick<ApplySharedPointPaintOptions, 'ids' | 'pointRadiusExpression' | 'strokeWidthExpression' | 'outerStrokeWidthExpression' | 'strokeColorExpression' | 'outerStrokeColorExpression' | 'pointColorExpression' | 'pointTranslate' | 'selectedTranslate' | 'selectionGroundBadgeFallbackColor' | 'pointOpacityExpression' | 'selectionGroundBadge' | 'selectedDarken'>): void;
/** Selected rounded-rect chrome — same tokens/radii as circle selection. */
export declare function applySharedPointRoundedRectSelectionChrome(map: MapInstance, pointLayerId: string, options: {
    accentColor: string;
    outerAccentColor?: string;
    white: string;
    selectedRadius: unknown;
    ringWidth: number | unknown[];
    outerStrokeWidth: number;
    iconTranslate: unknown;
}): void;
/** @deprecated Use {@link applySharedPointRoundedRectSelectionChrome}. */
export declare const applySharedPointRoundedResourceSelectionChrome: typeof applySharedPointRoundedRectSelectionChrome;
export type EnsureSharedPointRoundedChromeOptions = {
    sourceId: string;
    pointLayerId: string;
    fallbackColor: string;
    pointIconTranslate?: unknown[];
    pointRadius?: unknown;
    coloredRingWidth?: number | unknown[];
    outerStrokeWidth?: number | unknown[];
    ringColorExpression?: unknown;
    outerColorExpression?: unknown | string;
    /** Resting drop shadow — pass the circle glow paint so both shapes cast the same shadow. */
    shadowRadius?: unknown;
    shadowOpacity?: unknown;
    shadowTranslate?: unknown;
    /** When set, layered below this id on add. */
    beforeId?: string;
};
export declare function ensureSharedPointRoundedRectChromeLayers(map: MapInstance, options: EnsureSharedPointRoundedChromeOptions): void;
/** Selection-source rounded rects (lifted via icon-translate). */
export declare function ensureSharedPointSelectionRoundedRectChromeLayers(map: MapInstance, options: EnsureSharedPointRoundedChromeOptions): void;
/** Legacy alias — only adds the body layer. */
export type EnsureSharedPointRoundedBodyLayersOptions = EnsureSharedPointRoundedChromeOptions;
export declare function ensureSharedPointRoundedBodyLayers(map: MapInstance, options: EnsureSharedPointRoundedBodyLayersOptions): void;
export { SHARED_POINT_MARKER_SHAPE_PROPERTY };
