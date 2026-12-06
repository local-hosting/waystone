import type { MapInstance } from '../../providers/types';
/** Pre-blurred black rounded rect (non-SDF) — legacy sprite id; no longer painted. */
export declare const WS_ROUNDED_RECT_SHADOW_IMAGE_ID = "ws-marker-rounded-rect-shadow";
export declare function sharedPointRoundedShadowLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionRoundedShadowLayerId(pointLayerId: string): string;
/** `icon-size` so the rounded shadow spans the same radius as the circle shadow. */
export declare function sharedPointRoundedShadowIconSizeExpression(shadowRadius: unknown): unknown;
export type EnsureRoundedShadowLayerOptions = {
    layerId: string;
    source: string;
    shadowRadius: unknown;
    opacity: unknown;
    translate: unknown;
    beforeId?: string;
};
/** Hide legacy rounded-rect sprite shadows — soft circle glow casts for every shape. */
export declare function hideRoundedShadowLayer(map: MapInstance, layerId: string): void;
/** @deprecated Prefer {@link hideRoundedShadowLayer} — square sprites never read as soft shadows. */
export declare function ensureRoundedShadowLayer(map: MapInstance, options: EnsureRoundedShadowLayerOptions): void;
