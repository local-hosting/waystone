/**
 * Feature-state hover utilities
 *
 * Single place for hover highlight logic: set/clear feature-state and
 * build data-driven opacity expressions. Used by PointElement and by
 * apps (e.g. shared point layers) that render many points from one source.
 *
 * This is the SOURCE OF TRUTH for all hover visual behavior in Waystone.
 */
/**
 * Hover visual configuration - centralized settings for consistent hover behavior.
 * Used by both individual gk-point elements and shared point layers.
 */
export declare const HOVER_CONFIG: {
    /** Scale factor for hover glow radius vs base glow */
    readonly glowRadiusScale: 1.45;
    /** Default glow opacity on dedicated hover layer */
    readonly glowOpacity: 0.65;
    /** Blur for hover glow (MapLibre 0–1; keep below 1 to avoid muddy halos) */
    readonly glowBlur: 0.55;
    /** Point stroke width on hover (0 = glow-only hover feedback) */
    readonly pointStrokeWidth: 0;
    /** Point stroke color on hover (unused when pointStrokeWidth is 0) */
    readonly pointStrokeColor: "#FFFFFF";
    /** Point opacity on hover */
    readonly pointOpacity: 1;
};
export interface MapWithFeatureState {
    setFeatureState?(state: {
        source: string;
        id: string | number;
    }, props: {
        hover: boolean;
    }): void;
    removeFeatureState?(state: {
        source: string;
        id: string | number;
    }): void;
    getSource?(id: string): unknown;
    getCanvas?(): {
        style?: {
            cursor?: string;
            setProperty?(property: string, value: string, priority?: string): void;
        };
    } | undefined;
}
export interface CreateHoverStateHandlersOptions {
    map: MapWithFeatureState | null | undefined;
    /** Resolve source ID for the hovered feature (e.g. from event or fixed for single-point) */
    getSourceId: (e?: {
        features?: Array<{
            properties?: Record<string, unknown>;
        }>;
    }) => string;
    /** Resolve feature ID for feature-state (must match source promoteId) */
    getFeatureId: (e: {
        features?: Array<{
            properties?: Record<string, unknown>;
        }>;
    }) => string | number | null;
}
export interface HoverStateHandlers {
    onMouseEnter: (e: {
        features?: Array<{
            properties?: Record<string, unknown>;
        }>;
    }) => void;
    onMouseLeave: () => void;
}
/** Default opacity when hovered (highlight glow) */
export declare const HOVER_GLOW_OPACITY: 0.65;
/** Default opacity for point circle when hovered */
export declare const HOVER_POINT_OPACITY: 1;
/** Default opacity when focused (more prominent than hover) */
export declare const FOCUS_GLOW_OPACITY = 0.9;
/** Default opacity for point circle when focused */
export declare const FOCUS_POINT_OPACITY = 1;
export declare function scaleRadiusForHover(baseRadius: unknown[] | number): unknown[] | number;
/**
 * Get hover point paint properties for brightness effect.
 * Apply these to a hover point layer.
 */
export declare function getHoverPointPaint(baseColor: string | unknown[]): Record<string, unknown>;
/**
 * Build MapLibre circle-opacity expression: hover => hoverOpacity, else defaultOpacity.
 * Use with a source that has promoteId and layers that receive feature-state from setFeatureState.
 * defaultOpacity can be a number or a data-driven expression (e.g. rating-based opacity).
 */
export declare function buildOpacityWithHoverExpression(defaultOpacity: number | unknown[] | string, hoverOpacity: number | string): unknown[];
/**
 * Grounded badge selection: hide the resting stack on the main source while
 * `feature-state.selected` is set (selection source draws the lifted badge).
 */
export declare function buildOpacityHideRestingWhenSelectedExpression(defaultOpacity: number | unknown[] | string, hoverOpacity?: number | string, selectedOpacity?: number): unknown[];
/**
 * Build MapLibre circle-opacity expression that handles both focus and hover states.
 * Priority: focus > hover > default
 * Use with a source that has promoteId and layers that receive feature-state.
 */
export declare function buildOpacityWithFocusAndHoverExpression(defaultOpacity: number | unknown[], hoverOpacity: number, focusOpacity: number): unknown[];
/**
 * Create mouseenter/mouseleave handlers that set/clear feature-state hover and cursor.
 * Call this once and attach to your layer(s). App-specific logic (e.g. prefetch) can wrap or run after onMouseEnter.
 */
export declare function createHoverStateHandlers(options: CreateHoverStateHandlersOptions): HoverStateHandlers;
