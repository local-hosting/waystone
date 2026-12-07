/**
 * MapLibre paint/layout expressions for shared point layers.
 *
 * Prefer pre-computing colors on feature properties (_color) and using simple
 * coalesce/get expressions — complex data-driven paint causes MapTiler to drop
 * features at low zoom when per-tile rendering budgets are exceeded.
 */
import type { FeatureCollection, Point } from 'geojson';
import type { MapInstance } from '../../providers/types';
/** Min point radius (px). Safari needs ≥2px or circles can vanish when zoomed out. */
export declare const SHARED_POINT_MIN_RADIUS_PX = 2.8;
/**
 * At or below this zoom, floating badges render as shining dots (solid key color on a
 * glow) — the white core and rims swamp tiny dots on regional/continental views.
 */
export declare const SHARED_POINT_ZOOMED_OUT_MAX_ZOOM = 9;
/** Selected dot is slightly larger than resting dots when zoomed out. */
/** Keep selected dot the same size as resting when zoomed out — no click grow/jump. */
export declare const SHARED_POINT_ZOOMED_OUT_SELECTED_RADIUS_SCALE = 1;
/** Zoomed-out dot core color (key lightened by `--ws-badge-dot-lighten`). */
export declare const SHARED_POINT_DOT_COLOR_PROPERTY = "_colorDot";
/** Zoomed-out core: annotated bright dot color, else the key ring color. */
export declare function sharedPointDotColorExpression(keyColor: unknown): unknown[];
/** Default glow opacity for shared point layers. */
export declare const SHARED_POINT_UNIFORM_GLOW_OPACITY = 0.24;
/** Prod-visible hero glow opacity (matches --ws-point-glow-opacity). */
export declare const SHARED_POINT_DEFAULT_GLOW_OPACITY = 0.4;
/** Prod-visible hero glow blur. */
export declare const SHARED_POINT_DEFAULT_GLOW_BLUR = 1.5;
/** Soft edge for glow halos (higher = more fade at edge). */
export declare const SHARED_POINT_GLOW_BLUR = 2.75;
/** Scale glow radius vs point radius for a larger click/hover hit area. */
export declare const SHARED_POINT_GLOW_HIT_AREA_SCALE = 2.5;
/** Default glow hover opacity when the app does not pass a theme-specific value. */
export declare const SHARED_POINT_DEFAULT_GLOW_HOVER_OPACITY = 0.65;
/** Non-primary values render slightly smaller when using brand-based radius scaling. */
export declare const SHARED_POINT_SECONDARY_RADIUS_SCALE = 0.9;
/** Point radius by zoom — slightly larger at high zoom for visibility. */
export declare const SHARED_POINT_RADIUS_EXPRESSION: unknown[];
/** Hover glow radius — uniform for all features. */
export declare const SHARED_POINT_HOVER_GLOW_RADIUS_EXPRESSION: unknown[];
/**
 * Floating-badge style (alongside the standard filled-dot + hit-area glow):
 * soft/white center → colored ring → outer stroke → ground shadow under a floated badge.
 * Radius tracks map zoom — readable at city scale, larger when zoomed in.
 */
/** Bump when floating-badge size/look constants change so apps re-apply paint. */
export declare const SHARED_POINT_FLOATING_BADGE_PAINT_REVISION = 69;
/**
 * Badge core radius by zoom — linear + dense stops so size grows evenly while zooming
 * (no late exponential spike at street scale). Regional + city views stay pin-sized.
 */
export declare const SHARED_POINT_FLOATING_BADGE_RADIUS_EXPRESSION: unknown[];
/** Colored ring width — none when zoomed out (shining dots); readable key band from city scale in. */
export declare function sharedPointFloatingBadgeRingWidthExpression(maxWidth?: number): unknown[];
/**
 * Outer stroke width by zoom. Resting uses darker-key width; selection may pass a
 * wider selected token (white outer on the selection stack).
 */
export declare function sharedPointFloatingBadgeOuterStrokeWidthExpression(maxWidth?: number): number | unknown[];
/** Zoom step: `zoomedOut` at/below {@link SHARED_POINT_ZOOMED_OUT_MAX_ZOOM}, else `zoomedIn`. */
export declare function sharedPointZoomedOutStep(zoomedOut: unknown, zoomedIn: unknown): unknown[];
/**
 * Glass layer paint: frosted soft disc behind circle badges zoomed in; zoomed out it is
 * the shining-dot glow (key color, {@link SHARED_POINT_DEFAULT_GLOW_OPACITY}) behind every
 * shape, matching the standard filled-dot + glow maps.
 */
export declare function sharedPointGlassPaint(options: {
    glassRadius: unknown;
    glassColor: unknown;
    glowColor: unknown;
    pointRadius: unknown;
    ringWidth: number | unknown[];
    glassOpacity?: number;
    glassBlur?: number;
}): Record<string, unknown>;
/**
 * Selected badge middle ring: white zoomed in; key color zoomed out so the dot stays solid
 * and the separate selection ring (white, with a gap) marks it.
 */
export declare function sharedPointSelectedMiddleRingColor(accentColor: unknown, white?: unknown): unknown[];
/** Resting glyph tint — hidden when zoomed out, where it reads as a white speck. */
export declare function sharedPointRestingGlyphColor(glyphColor: string): unknown[];
/** Resting outer-stroke width with the white rim removed when zoomed out. */
export declare function sharedPointRestingOuterStrokeWidth(width: number | unknown[], minZoom?: number): unknown[];
export declare const SHARED_POINT_FLOATING_BADGE_FILL = "#ffffff";
/** Neutral key when neither the feature nor the app supplies a color. */
export declare const SHARED_POINT_FLOATING_BADGE_FALLBACK_COLOR = "#888888";
/** HSV brighten (0–1) of the key color for the frosted glass disc. */
export declare const SHARED_POINT_FLOATING_BADGE_SOFT_BRIGHTEN = 0.55;
export declare const SHARED_POINT_FLOATING_BADGE_SOFT_COLOR_PROPERTY = "_colorSoft";
/** Unselected key color — HSV brighten (0–1) so the hue stays saturated, not washed white. */
export declare const SHARED_POINT_FLOATING_BADGE_RESTING_BRIGHTEN = 0.3;
/** Unselected key color — HSV saturation boost (0–1) for a more intense hue. */
export declare const SHARED_POINT_FLOATING_BADGE_RESTING_SATURATE = 0.45;
/** Raw locker/brand key before resting brighten — re-annotation reads this first. */
export declare const SHARED_POINT_FLOATING_BADGE_KEY_COLOR_PROPERTY = "_colorKey";
/** Frosted disc behind unselected badges (MapLibre blur stand-in for glass). */
export declare const SHARED_POINT_FLOATING_BADGE_GLASS_OPACITY = 0.38;
export declare const SHARED_POINT_FLOATING_BADGE_GLASS_BLUR = 0.65;
/** Tight frost bloom — must stay smaller than the ground shadow after float. */
export declare const SHARED_POINT_FLOATING_BADGE_GLASS_PAD = 1.5;
export declare const SHARED_POINT_FLOATING_BADGE_COLORED_RING_WIDTH = 9;
/** Outer band peeks from under core+ring — resting uses darker key; selected gets white. */
export declare const SHARED_POINT_FLOATING_BADGE_OUTER_STROKE_WIDTH = 2.5;
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_OUTER_STROKE_WIDTH = 3;
/** Unselected light outer (and CSS `--ws-badge-outer-stroke` default). */
export declare const SHARED_POINT_FLOATING_BADGE_OUTER_STROKE_COLOR = "#ffffff";
/** Mix key toward black for the selected outer rim (0–1). */
export declare const SHARED_POINT_FLOATING_BADGE_OUTER_DARKEN = 0.28;
export declare const SHARED_POINT_FLOATING_BADGE_OUTER_COLOR_PROPERTY = "_colorOuter";
/** Unselected key ring — opaque so the basemap doesn't wash out the brightened key. */
export declare const SHARED_POINT_FLOATING_BADGE_STROKE_OPACITY = 1;
/** Resting outer rim opacity. */
export declare const SHARED_POINT_FLOATING_BADGE_OUTER_STROKE_OPACITY = 0.95;
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_COLOR = "#000000";
/** Resting ground wash — slightly quieter than selected. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_OPACITY = 0.14;
/** Soft edge so the shadow reads as diffuse contact, not a sharp ellipse. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_BLUR = 0.8;
/**
 * Pad past the full badge (fill + ring + outer band) — the cast offset does the peeking.
 * Zoom stops keep continental pads tiny (no fat black disks).
 */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_RADIUS_PAD = 2;
/** Screen-space drop: slight SE cast (one light source from the NW). */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_TRANSLATE: [number, number];
/** Resting viewport lift — unselected badges stay grounded (deep zoom max). */
export declare const SHARED_POINT_FLOATING_BADGE_FLOAT_TRANSLATE: [number, number];
/** Active/selected badge — lifts above the map; shadow stays put (deep zoom max). */
/** Defaults match float height — apps that want settle override `--ws-badge-selected-y`. */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_TRANSLATE: [number, number];
export declare const SHARED_POINT_FLOATING_BADGE_SELECT_ANIMATION_MS = 180;
/** Hover ring color lerp duration (linear — instant start/stop, fluid mid). */
export declare const SHARED_POINT_FLOATING_BADGE_HOVER_ANIMATION_MS = 120;
/** Mix toward white on hover (0–1) — unused; hover uses key glow layer instead. */
export declare const SHARED_POINT_FLOATING_BADGE_HOVER_LIGHTEN = 0;
/** Mix toward black on select (0–1) — 0 keeps the intensified resting hue when selected. */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_DARKEN = 0;
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_COLOR_PROPERTY = "_colorSelected";
/** Outer white stroke width on hover — unused (stroke stays put). */
export declare const SHARED_POINT_FLOATING_BADGE_HOVER_OUTER_STROKE_WIDTH = 9;
/** Hover keeps resting height — lighten only, no raise/lower (deep zoom max). */
export declare const SHARED_POINT_FLOATING_BADGE_HOVER_TRANSLATE: [number, number];
/** Scale ground-shadow radius while hovered (< 1). */
export declare const SHARED_POINT_FLOATING_BADGE_HOVER_SHADOW_SCALE = 0.78;
/** Selected shadow scale — same footprint as resting (no size jump on click). */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_SHADOW_SCALE = 1;
/** Selected ground-shadow — only a touch stronger than resting. */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_SHADOW_OPACITY = 0.34;
/**
 * Float height as a fraction of max Y by zoom — near 0 when zoomed out so dots stay on points.
 * City zooms lift enough that frosted glass clears the ground shadow.
 * Stops: [zoom, fraction].
 */
export declare const SHARED_POINT_FLOATING_BADGE_FLOAT_Y_ZOOM_STOPS: [number, number][];
/** Shadow pad fraction by zoom — tiny when zoomed out so ground contact matches the dot. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_PAD_ZOOM_STOPS: [number, number][];
/** Shadow opacity / blur / cast fraction by zoom — readable by city zoom, faint far out. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_STRENGTH_ZOOM_STOPS: [number, number][];
/** Viewport-aligned so pitch does not squash or skew the cast under the upright badge. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_PITCH_ALIGNMENT: "viewport";
/** Upright badge disks stay above Mapbox `fill-extrusion` depth (3D buildings). */
export declare const SHARED_POINT_FLOATING_BADGE_MARKER_PITCH_ALIGNMENT: "viewport";
export declare const SHARED_POINT_FLOATING_BADGE_MARKER_PITCH_SCALE: "viewport";
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_TRANSLATE_ANCHOR: "viewport";
/** Viewport scale keeps every shadow disc round — `map` made casts lean differently across the view. */
export declare const SHARED_POINT_FLOATING_BADGE_SHADOW_PITCH_SCALE: "viewport";
export declare const SHARED_POINT_FLOATING_BADGE_SELECTION_SHADOW_COLOR = "rgba(0, 0, 0, 0.32)";
/** Floating-badge select = lifted badge only — no halo (transparent if anything restores stroke). */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTION_RING_COLOR = "rgba(0, 0, 0, 0)";
/** Selected badge keeps the same radius as resting (only height changes). */
export declare const SHARED_POINT_FLOATING_BADGE_SELECTED_RADIUS_SCALE = 1;
export declare const SHARED_POINT_FLOATING_BADGE_RING_STROKE_WIDTH: number;
/** `case` on feature-state `selected` (requires source `promoteId`). */
export declare function sharedPointFeatureStateSelectedCase(selectedValue: unknown, defaultValue: unknown): unknown[];
/**
 * Filter that drops one feature from floating layers while a grounded selection badge shows.
 * Prefer this over feature-state opacity — MapTiler helper sources often lack promoteId.
 */
export declare function sharedPointExcludeFeatureIdFilter(promoteId: string, featureId: string | null | undefined): unknown[] | null;
/** Exclude several feature ids (e.g. selected + hovered) from floating badge layers. */
export declare function sharedPointExcludeFeatureIdsFilter(promoteId: string, featureIds: Array<string | null | undefined>): unknown[] | null;
export type SyncSharedPointSelectedLayerFilterOptions = {
    pointLayerId: string;
    glowLayerId?: string;
    promoteId: string;
    featureId: string | null;
};
/**
 * Hide the selected feature on the resting stack while the selection source
 * draws the grounded badge (so select can settle without a double marker).
 */
export declare function syncSharedPointSelectedLayerFilter(map: {
    getLayer?(id: string): unknown;
    setFilter?(id: string, filter: unknown[] | null): void;
}, options: SyncSharedPointSelectedLayerFilterOptions): void;
export declare function scaleInterpolateRadiusStops(interpolate: unknown[], scale: number): unknown[];
/**
 * MapTiler rejects `['*', interpolate, case|match]`. Expand into case branches with
 * scaled interpolate stops per branch.
 */
export declare function expandInterpolateCaseMultiply(interpolate: unknown[], caseExpression: unknown[], outerScale?: number): unknown[];
/** MapTiler-safe glow radius derived from the point radius expression. */
export declare function sharedPointGlowRadiusFromPointExpression(pointRadiusExpression: unknown[], hitAreaScale?: number): unknown[];
export declare function paintColorFromProperty(property?: string, fallback?: string): unknown[];
export declare function sharedPointRadiusByPropertyExpression(property: string, primaryValue: string, secondaryScale?: number): unknown[];
export declare function sharedPointColorExpression(options: {
    colorProperty?: string;
    colorFallback?: string;
    primaryProperty?: string;
    primaryValue?: string;
    primaryFillColor?: string;
    hasSecondaryValues?: boolean;
}): unknown[];
export declare function circleSortKeyByProperty(property: string, value: string): unknown[];
export declare function sharedPointStrokeWidthExpression(): unknown[];
export declare function sharedPointStrokeColorExpression(): unknown[];
/** Default circle-stroke-width when outlining points from fill color. */
export declare const SHARED_POINT_STROKE_FROM_FILL_WIDTH = 1.25;
/** Transforms a fill hex into a stroke hex (e.g. host `blendHexWithBlack`). */
export type SharedPointFillColorTransform = (fillHex: string) => string;
/** Light-basemap outline width derived from fill (not selection ring). */
export declare function sharedPointStrokeFromFillWidthExpression(width?: number): unknown[];
/**
 * Stroke color: feature `_stroke` when present, else `transformFill(fallbackFill)`.
 * Pair with `annotatePointFeaturesStrokeFromFill` for per-feature colors.
 * Pass host identity `blendHexWithBlack` (or similar) as `transformFill`.
 */
export declare function sharedPointStrokeFromFillColorExpression(fallbackFill: string, transformFill: SharedPointFillColorTransform, strokeProperty?: string): unknown[];
export type AnnotatePointStrokeFromFillOptions = {
    fallbackFill: string;
    /** Color transform — typically host identity `blendHexWithBlack`. */
    transformFill: SharedPointFillColorTransform;
    colorProperty?: string;
    strokeProperty?: string;
    /** When false, returns the collection unchanged. */
    enabled?: boolean;
};
/** Adds `_stroke` from each feature’s fill via `transformFill`. */
export declare function annotatePointFeaturesStrokeFromFill(collection: FeatureCollection<Point>, options: AnnotatePointStrokeFromFillOptions): FeatureCollection<Point>;
import { type SharedPointLayerIds } from './shared-point/layer-ids';
/** Read a numeric paint width from a number or `['literal', n]` expression. */
export declare function literalNumberFromPaintExpression(expr: unknown, fallback?: number): number;
/** Sample a zoom-interpolate curve at `zoom` (piecewise exponential / linear). */
export declare function sampleZoomInterpolateValue(expr: unknown[], zoom: number): number;
/**
 * Sum two zoom-interpolate curves into one interpolate.
 * MapLibre rejects `['+', interpolate, interpolate]` for `circle-radius`.
 */
export declare function mergeZoomInterpolateSum(a: unknown[], b: unknown[]): unknown[];
/**
 * Where the outer circle-stroke starts: fill radius + colored ring width.
 * Fill plugs the seam under the ring; stroke draws the smooth visible rim.
 */
export declare function sharedPointFloatingBadgeOuterStrokeRadius(pointRadius: unknown, coloredRingWidth: number | unknown[]): unknown;
/**
 * Full outer extent (fill + ring + outer band) — glass / shadow sizing.
 */
export declare function sharedPointFloatingBadgeOuterDiscRadius(pointRadius: unknown, coloredRingWidth: number | unknown[], outerStrokeWidth: number | unknown[]): unknown;
/**
 * Radius after adding a stroke/band width to a fill radius.
 * MapLibre draws circle-stroke outside circle-radius; filled discs use the same sum.
 * `strokeWidth` may be a zoom interpolate (badge stack scales with the map).
 * Never emits `['+', interpolate(zoom), …]` — Mapbox rejects nested zoom in circle-radius.
 */
export declare function sharedPointRadiusPlusStrokeWidth(pointRadius: unknown, strokeWidth: number | unknown[]): unknown;
/** Offset every numeric stop in an interpolate radius (or wrap with `+`). */
export declare function sharedPointOffsetRadiusExpression(pointRadius: unknown[], pad: number): unknown[];
/** Piecewise sample of zoom→fraction stops (matches exponential 1.75 interpolate shape). */
export declare function sampleSharedPointZoomStopFraction(stops: [number, number][], zoom: number): number;
/** Viewport `circle-translate` with x locked to 0 (straight up on screen). */
export declare function sharedPointFloatingBadgeViewportTranslate(y: number): [number, number];
/** True when `circle-translate` is a zoom interpolate expression. */
export declare function sharedPointFloatingBadgeIsZoomTranslateExpression(translate: unknown): translate is unknown[];
/** Keep numeric lifts on the Y axis; pass zoom expressions through unchanged. */
export declare function sharedPointFloatingBadgeNormalizeViewportTranslate(translate: [number, number] | unknown[]): [number, number] | unknown[];
/** Near-equal screen translates — skip restarting a lift that is already there. */
export declare function sharedPointFloatingBadgeTranslatesNearlyEqual(a: [number, number], b: [number, number], epsilon?: number): boolean;
/** Linear lerp between two viewport translates (`t` clamped 0–1). */
export declare function sharedPointFloatingBadgeLerpTranslate(from: [number, number], to: [number, number], t: number): [number, number];
/** Viewport translate at a zoom — used by select/hover JS animation. */
export declare function sharedPointFloatingBadgeTranslateAtZoom(maxY: number, zoom: number): [number, number];
/** Zoom-interpolated `circle-translate` so float height collapses when zoomed out. */
export declare function sharedPointFloatingBadgeTranslateExpression(maxY: number): unknown[];
/** Zoom-interpolated shadow cast offset. */
export declare function sharedPointFloatingBadgeShadowTranslateExpression(maxTranslate?: [number, number]): unknown[];
/** Zoom-interpolated shadow opacity (faint far out). */
export declare function sharedPointFloatingBadgeShadowOpacityExpression(maxOpacity?: number): unknown[];
/** Zoom-interpolated shadow blur (tight far out). */
export declare function sharedPointFloatingBadgeShadowBlurExpression(maxBlur?: number): unknown[];
/**
 * Ground-shadow radius = fill radius + zoom-scaled pad.
 * Far out the pad collapses so the shadow stays a tiny contact under the dot.
 */
export declare function sharedPointFloatingBadgeShadowRadiusExpression(pointRadius?: unknown[], maxPad?: number): unknown[];
/** Radius for the active selection badge (same size as idle by default). */
export declare function sharedPointFloatingBadgeSelectedRadiusExpression(pointRadius?: unknown[], scale?: number): unknown[];
export declare function sharedPointFloatingBadgeSelectionTranslateAt(from: [number, number], to: [number, number], elapsedMs: number, durationMs?: number): [number, number];
/** Lerp hover ring color between resting and lit over `durationMs` (linear). */
export declare function sharedPointFloatingBadgeHoverRingColorAt(from: string, to: string, elapsedMs: number, durationMs?: number): string;
export type AnnotateFloatingBadgeHoverOptions = {
    fallbackColor: string;
    colorProperty?: string;
    hoverProperty?: string;
    softProperty?: string;
    amount?: number;
    softAmount?: number;
    selectedProperty?: string;
    selectedAmount?: number;
    outerProperty?: string;
    outerAmount?: number;
    /** Defaults to `--ws-badge-resting-brighten`. */
    restingBrighten?: number;
    /** Defaults to `--ws-badge-resting-saturate`. */
    restingSaturate?: number;
    /**
     * When true, every feature uses `fallbackColor` as the key (locker identity).
     * Ignores stale per-feature `_color` / `_colorKey` / `_colorResting`.
     */
    forceFallbackKey?: boolean;
    /** When set, stamps `_colorHover` to this hex (app accent) instead of lightening the key. */
    hoverColor?: string;
    /** When set, stamps `_colorSelected` to this hex instead of darkening the key. */
    selectedColor?: string;
};
/** Soft fill/outer tint from key color (unselected badges). */
export declare function sharedPointFloatingBadgeSoftColor(keyColor: string, amount?: number): string;
/** Unselected ring / rounded body color from the raw key. */
export declare function sharedPointFloatingBadgeRestingColor(keyColor: string, brighten?: number, saturate?: number): string;
/** Dark fill tint from key color (selected badge core). */
export declare function sharedPointFloatingBadgeSelectedColor(keyColor: string, amount?: number): string;
/** Selected outer rim — same hue as the key ring, slightly darker. */
export declare function sharedPointFloatingBadgeOuterColor(keyColor: string, amount?: number): string;
/**
 * Resting locker/key color for selection (not hover-lit `_color`).
 * Hover may have overwritten `_color` with the lit tint — prefer `_colorResting`.
 */
export declare function resolveFloatingBadgeSelectionKeyColor(properties: Record<string, unknown> | null | undefined, fallbackColor: string): string;
/** Darkened key for lifted selection fill / rounded body. */
export declare function resolveFloatingBadgeSelectionAccentColor(properties: Record<string, unknown> | null | undefined, fallbackColor: string, selectedDarken?: number): string;
/** MapLibre fill for the lifted selection badge — prefers annotated `_colorSelected`. */
export declare function sharedPointFloatingBadgeSelectionFillExpression(fallbackColor: string, options?: {
    colorProperty?: string;
    selectedProperty?: string;
    selectedDarken?: number;
}): unknown[];
/** Resting key color when painting / re-syncing GeoJSON (locker identity or per-feature brand). */
export declare function resolveFloatingBadgeAnnotateKeyColor(properties: Record<string, unknown>, fallbackColor: string, colorProperty?: string): string;
/** Adds `_colorHover` + `_colorSoft` for floating-badge hover / unselected fill paint. */
export declare function annotatePointFeaturesFloatingBadgeHover(collection: FeatureCollection<Point>, options: AnnotateFloatingBadgeHoverOptions): FeatureCollection<Point>;
/** Design-token values for floating-badge look (from `--ws-badge-*`). */
export type SharedPointFloatingBadgeTokens = {
    fill: string;
    outerStrokeColor: string;
    shadowColor: string;
    shadowOpacity: number;
    shadowBlur: number;
    shadowRadiusPad: number;
    coloredRingWidth: number;
    outerStrokeWidth: number;
    /** Selected badge bands — default to the resting widths. */
    selectedRingWidth: number;
    selectedOuterStrokeWidth: number;
    glassOpacity: number;
    glassBlur: number;
    glassPad: number;
    strokeOpacity: number;
    outerStrokeOpacity: number;
    hoverLighten: number;
    selectedDarken: number;
    /** Selected outer rim darken toward black (0–1). */
    outerDarken: number;
    hoverOuterStrokeWidth: number;
    hoverShadowScale: number;
    /** Resting shadow radius multiplier — below 1 tightens it into a contact dot. */
    shadowScale: number;
    selectedShadowScale: number;
    selectedShadowOpacity: number;
    /** Selected ground-shadow `circle-blur` (defaults to `shadowBlur`); lower = tighter edge. */
    selectedShadowBlur: number;
    /** Selected ground-shadow offset (px) — larger y peeks the contact spot out below the badge. */
    selectedShadowTranslate: [number, number];
    floatTranslate: [number, number];
    hoverTranslate: [number, number];
    selectedTranslate: [number, number];
    selectAnimationMs: number;
    hoverAnimationMs: number;
    /** Multiplies every badge radius stop (1 = default size). */
    sizeScale: number;
    /** Unselected key color — HSV value boost (0–1). */
    restingBrighten: number;
    /** Unselected key color — HSV saturation boost (0–1). */
    restingSaturate: number;
    /** Zoomed-out dot core mix toward white (0–1) — bright shining dots on dark basemaps. */
    dotLighten: number;
    /** Resting ground-shadow offset (px, deep zoom max). */
    shadowTranslate: [number, number];
    /** Resource glyph tint on the key-colored body. */
    glyphColor: string;
    /** Marker key when a feature has no color and the app passes none. */
    fallbackColor: string;
};
/** Badge radius by zoom, scaled by `--ws-badge-size-scale`. */
export declare function sharedPointFloatingBadgeRadiusExpression(scale?: number): unknown[];
/** Read `--ws-badge-*` design tokens (fallback to shared-point constants). */
export declare function resolveSharedPointFloatingBadgeTokens(element?: Element | null): SharedPointFloatingBadgeTokens;
export type SharedPointFloatingBadgePaintOptions = {
    /** Fallback ring color when feature `_color` (or `colorProperty`) is missing. */
    fallbackColor: string;
    colorProperty?: string;
    /** Element that carries `--ws-badge-*` tokens (defaults to `document.documentElement`). */
    themeElement?: Element | null;
    /**
     * When true, GeoJSON annotate re-keys every feature from `fallbackColor`
     * (one locker identity color — no per-feature hue drift).
     */
    forceFallbackKey?: boolean;
    /**
     * When true, resting cores use the key color (not white fill) so pins don't
     * read as a second pale color next to solid key selection / rounded badges.
     */
    solidKeyCore?: boolean;
};
/**
 * Reusable floating-badge paint (ground shadow respects map pitch/perspective).
 * Look knobs come from `--ws-badge-*` design tokens; selection uses JS lift animation.
 * Pass into `createSharedPointLayersFromPaint` / orchestrator `getPaintConfig`.
 */
export declare function sharedPointFloatingBadgePaintExpressions(options: SharedPointFloatingBadgePaintOptions): {
    pointColorExpression: unknown[];
    pointRadiusExpression: unknown[];
    glowColorExpression: string;
    glowOpacity: unknown[];
    glowBlur: unknown[];
    glowRadiusExpression: unknown[];
    glowTranslate: unknown[];
    glowPitchAlignment: "viewport";
    glowPitchScale: "viewport";
    glowTranslateAnchor: "viewport";
    pointTranslate: unknown[];
    hoverTranslate: unknown[];
    /** Screen-space float — rest/select translate goes straight up, not map-north. */
    pointTranslateAnchor: "viewport";
    selectionShadowTranslate: unknown[];
    selectionGroundBadge: true;
    selectionGroundBadgeFallbackColor: string;
    /** Spare selection-source chrome (hidden) — outer matches selected darker key. */
    selectionFillExpression: string;
    selectionStrokeColorExpression: unknown[];
    selectionOuterStrokeColorExpression: unknown[];
    selectedDarken: number;
    selectedShadowScale: number;
    selectedShadowOpacity: number;
    /** Skip feature-state glow expand on the ground-shadow layer — hover uses `${glow}-hover`. */
    skipFeatureStateHoverGlow: true;
    strokeWidthExpression: unknown[];
    strokeColorExpression: unknown[];
    strokeOpacity: number;
    outerStrokeWidthExpression: unknown[];
    outerStrokeColorExpression: unknown[];
    outerStrokeOpacity: number;
    glassColorExpression: unknown[];
    glassOpacity: number;
    glassBlur: number;
    glassRadiusExpression: unknown[];
    paintRevision: number;
    selectAnimationMs: number;
    hoverAnimationMs: number;
    selectedTranslate: unknown[];
    selectionGroundBadgeForceFallbackKey: boolean;
};
/** Glass pad — almost none when zoomed out so continental views stay tidy. */
export declare function sharedPointFloatingBadgeGlassPadExpression(maxPad?: number): unknown[];
/** Soft blurred disc behind the unselected badge (past outer stroke). */
export declare function sharedPointFloatingBadgeGlassRadiusExpression(pointRadius?: unknown[], coloredRingWidth?: number | unknown[], outerStrokeWidth?: number | unknown[], glassPad?: number | unknown[]): unknown[];
export interface SharedPointFeatureStateHoverOptions {
    glowRadius: unknown[] | number;
    glowOpacity: number | unknown[];
    pointOpacity: number | unknown[];
    glowHoverOpacity: number;
}
export interface SharedPointFeatureStateHoverPaint {
    glowRadius: unknown[] | number;
    glowOpacity: unknown[];
    pointOpacity: unknown[];
}
/** Build MapLibre paint values for shared point feature-state hover. */
export declare function buildSharedPointFeatureStateHoverPaint(options: SharedPointFeatureStateHoverOptions): SharedPointFeatureStateHoverPaint;
export interface ApplySharedPointPaintOptions {
    ids: SharedPointLayerIds;
    pointColorExpression: string | unknown[];
    pointRadiusExpression: unknown[];
    glowColorExpression?: string | unknown[];
    glowOpacity?: number | unknown[];
    primarySortProperty?: string;
    primarySortValue?: string;
    strokeWidthExpression?: unknown[];
    strokeColorExpression?: unknown[];
    /** Outer stroke outside the colored ring (e.g. white halo). */
    outerStrokeWidthExpression?: unknown[];
    outerStrokeColorExpression?: string | unknown[];
    /** Unselected key-ring / outer-stroke opacity (selected stays fully opaque). */
    strokeOpacity?: number;
    outerStrokeOpacity?: number;
    /** Soft frosted disc behind unselected badges. */
    glassColorExpression?: unknown[];
    glassOpacity?: number;
    glassBlur?: number;
    glassRadiusExpression?: unknown[];
    /**
     * Glow/shadow radius. When set, overrides the default hit-area-scaled glow radius
     * (use for tight drop shadows under badges).
     */
    glowRadiusExpression?: unknown[];
    /**
     * Glow/shadow offset in px `[x, y]` (MapLibre: negatives = left/up).
     * Use `[0, 0]` to keep the shadow on the geographic spot.
     * May be a zoom interpolate of `['literal', [x, y]]`.
     */
    glowTranslate?: [number, number] | unknown[];
    /**
     * Ground-shadow pitch alignment. `'map'` foreshortens with camera pitch.
     */
    glowPitchAlignment?: 'map' | 'viewport';
    /**
     * Ground-shadow pitch scale. `'map'` scales with perspective distance.
     */
    glowPitchScale?: 'map' | 'viewport';
    /** `circle-translate-anchor` for the shadow (`viewport` = cast straight down the screen). */
    glowTranslateAnchor?: 'map' | 'viewport';
    /**
     * Point/badge offset in px `[x, y]` (MapLibre: negatives = left/up).
     * e.g. `[0, -5]` floats the badge above a ground shadow at the map spot.
     * May be a zoom interpolate of `['literal', [x, y]]`.
     */
    pointTranslate?: [number, number] | unknown[];
    /** Hover float translate (slightly higher than `pointTranslate`). Applied via JS on hover. */
    hoverTranslate?: [number, number] | unknown[];
    /** Selected badge lift translate (zoom expression or `[x, y]`). */
    selectedTranslate?: [number, number] | unknown[];
    /** `circle-translate-anchor` for badge layers (`viewport` = straight up on screen). */
    pointTranslateAnchor?: 'map' | 'viewport';
    /** Optional point opacity (e.g. hide when feature-state selected). */
    pointOpacityExpression?: number | unknown[];
    /** Selection ground-shadow offset (defaults in layer create). */
    selectionShadowTranslate?: [number, number] | unknown[];
    /** Selected ground-shadow radius scale (selection-source shadow layer). */
    selectedShadowScale?: number;
    /** Selected ground-shadow opacity (selection-source shadow layer). */
    selectedShadowOpacity?: number;
    /**
     * When true, selection source draws an enlarged grounded badge (floating-badge style).
     * Pair with feature-state `selected` opacity hide on the floating layers.
     */
    selectionGroundBadge?: boolean;
    /** Fallback ring color for the grounded selection badge (locker / theme color). */
    selectionGroundBadgeFallbackColor?: string;
    /** Re-key every feature from `selectionGroundBadgeFallbackColor` on annotate. */
    selectionGroundBadgeForceFallbackKey?: boolean;
    /** App accent for hover ring (annotated onto `_colorHover`; JS hover patch uses it). */
    hoverRingColor?: string;
    /** App accent for selected ring (annotated onto `_colorSelected`; leave-restore uses it). */
    selectedRingColor?: string;
    /** Selected badge fill (darkened key-color core). */
    selectionFillExpression?: string | unknown[];
    /** Mix toward black for annotated `_colorSelected` (see `--ws-badge-selected-darken`). */
    selectedDarken?: number;
    /** Selected badge ring stroke (white chrome). */
    selectionStrokeColorExpression?: string | unknown[];
    /** Selected badge outer stroke (key-color chrome). */
    selectionOuterStrokeColorExpression?: string | unknown[];
    /**
     * When true, do not scale/boost glow on hover (floating-badge ground shadow stays put).
     * Ring/outer stroke still use feature-state hover expressions from paint.
     */
    skipFeatureStateHoverGlow?: boolean;
    /** When set, glow/point layers use feature-state hover paint expressions. */
    featureStateHover?: SharedPointFeatureStateHoverOptions;
    /** Monotonic look revision — apps include this in paint fingerprints. */
    paintRevision?: number;
    /** Shadow blur — number or zoom interpolate. */
    glowBlur?: number | unknown[];
    selectAnimationMs?: number;
    hoverAnimationMs?: number;
}
export declare function sharedPointSelectionSourceHasFeature(map: MapInstance, sourceId: string): boolean;
export declare function sharedPointSelectionSourcePrimaryProperties(map: MapInstance, sourceId: string): Record<string, unknown> | undefined;
/** Apply paint/layout overrides to an existing shared point layer set. */
export declare function applySharedPointLayerPaint(map: MapInstance, options: ApplySharedPointPaintOptions): void;
/**
 * Attach a styledata listener until hover glow radius is applied (layer may appear async).
 * Returns cleanup to remove the listener.
 */
export declare function attachSharedPointHoverGlowRadiusSync(map: MapInstance, glowLayerId: string): () => void;
export * from './shared-point/layer-ids';
export { darkenHexTowardBlack, lightenHexTowardWhite, mixHexColors, } from '@local-hosting/waystone/core';
export { SHARED_POINT_BADGE_ICON_PROPERTY } from './shared-point-badge-constants';
