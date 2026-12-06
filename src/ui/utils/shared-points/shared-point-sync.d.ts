/**
 * Sync helpers for shared point layer sets (source + glow + point + hover + selection).
 */
import type { FeatureCollection } from 'geojson';
import type { MapInstance } from '../../providers/types';
import { applySharedPointLayerPaint, attachSharedPointHoverGlowRadiusSync, type ApplySharedPointPaintOptions, type SharedPointLayerIds } from '../paint/shared-point-paint';
/** Layer paint config passed through to createSharedPointLayers (layer-styles). */
export interface SharedPointLayerPaintConfig {
    circleColor: string | unknown[];
    circleOpacity: number | unknown[];
    circleStrokeColor: string | unknown[];
    circleStrokeWidth: number | unknown[];
    glowColor?: string | unknown[];
    glowOpacity: number | unknown[];
    glowHoverOpacity: number | unknown[];
    glowBlur: number | unknown[];
    pointRadius: unknown;
    glowRadius: unknown[];
    filter?: unknown[];
    beforeLayerId?: string;
    promoteId?: string;
    selectionRingColor?: string;
    selectionShadowColor?: string;
    selectionPointStrokeWidth?: number;
    outerStrokeColor?: string | unknown[];
    outerStrokeWidth?: number | unknown[];
    glowTranslate?: [number, number] | unknown[];
    glowPitchAlignment?: 'map' | 'viewport';
    glowPitchScale?: 'map' | 'viewport';
    pointTranslate?: [number, number] | unknown[];
    pointTranslateAnchor?: 'map' | 'viewport';
    hoverTranslate?: [number, number] | unknown[];
    selectedTranslate?: [number, number] | unknown[];
    selectionShadowTranslate?: [number, number] | unknown[];
    selectionGroundBadge?: boolean;
    selectionGroundBadgeFallbackColor?: string;
}
export type { SharedPointLayerIds, ApplySharedPointPaintOptions };
export interface RemoveMapSourcesOptions {
    sourcePrefix: string;
    keepSourceId: string;
}
/** Remove layers and sources whose source id starts with prefix, except keepSourceId. */
export declare function removeMapSourcesWithPrefix(map: MapInstance, options: RemoveMapSourcesOptions): void;
export declare function getSharedPointRelatedLayerIds(ids: SharedPointLayerIds): string[];
export declare function getSharedPointRelatedSourceIds(sourceId: string): string[];
/**
 * Tear down shared point layers/sources so they can be recreated with tolerance: 0.
 * Returns true when anything was removed.
 */
export declare function tearDownSharedPointLayers(map: MapInstance, ids: SharedPointLayerIds): boolean;
export declare function isMapTilerPointHelperAvailable(): boolean;
/** True when source, glow, and point layers for a shared point set are all mounted. */
export declare function isSharedPointLayerSetComplete(map: MapInstance, ids: SharedPointLayerIds): boolean;
/** Wait for glow + point layers; re-run heal until the shared point set is complete. */
export declare function waitForSharedPointLayerSetComplete(map: MapInstance, ids: SharedPointLayerIds, heal: () => void | Promise<void>, maxWaitMs?: number): Promise<boolean>;
/** Create a GeoJSON source with tolerance: 0 so points are not dropped at low zoom. */
export declare function ensureSharedPointGeoJsonSource(map: MapInstance, sourceId: string, geojson: FeatureCollection, promoteId: string): void;
export interface UpdateSharedPointSourceOptions {
    /** Defer setData via requestIdleCallback when feature count exceeds this threshold. */
    largeListThreshold?: number;
    idleTimeoutMs?: number;
}
/** Update shared point source data, optionally deferring for large lists. */
export declare function updateSharedPointSourceData(map: MapInstance, sourceId: string, geojson: FeatureCollection, options?: UpdateSharedPointSourceOptions): Promise<boolean>;
export interface CreateSharedPointLayerSetOptions extends SharedPointLayerPaintConfig {
    ids: SharedPointLayerIds;
    geojson: FeatureCollection;
    mapProvider?: string | null;
    useMapTilerPointHelper?: boolean;
    /** When true, glow/point layers respond to feature-state hover from setupHoverLayers. Default true. */
    useFeatureStateHover?: boolean;
}
/**
 * Create glow + point + hover + selection layers for a shared point source.
 * Source should already exist (see ensureSharedPointGeoJsonSource).
 */
export declare function createSharedPointLayerSet(map: MapInstance, options: CreateSharedPointLayerSetOptions): Promise<void>;
export interface SyncExistingSharedPointLayersOptions {
    map: MapInstance;
    ids: SharedPointLayerIds;
    geojson: FeatureCollection;
    paint: ApplySharedPointPaintOptions;
    updateOptions?: UpdateSharedPointSourceOptions;
    useFeatureStateHover?: boolean;
    glowHoverOpacity?: number;
    glowHitAreaScale?: number;
    pointOpacity?: number | unknown[];
    compactPoints?: boolean;
    embedPointScale?: number;
    referenceHeightPx?: number;
    glowBlur?: number | unknown[];
    /** Recreate missing glow/point layers when the set is incomplete. Default true. */
    healIncompleteLayerSet?: boolean;
    promoteId?: string;
    mapProvider?: string | null;
    useMapTilerPointHelper?: boolean;
    selectionRingColor?: string;
    selectionShadowColor?: string;
    selectionPointStrokeWidth?: number;
    layerSetWaitMs?: number;
}
/** Update data + paint on an existing shared point layer set. */
export declare function syncExistingSharedPointLayers(options: SyncExistingSharedPointLayersOptions): Promise<boolean>;
export { applySharedPointLayerPaint, attachSharedPointHoverGlowRadiusSync };
/** Pre-warm layer-styles during idle time (lazy-loaded ~300KB module). */
export declare function preloadSharedPointLayerStyles(): void;
export interface CreateSharedPointLayersFromPaintOptions {
    map: MapInstance;
    ids: SharedPointLayerIds;
    geojson: FeatureCollection;
    paint: ApplySharedPointPaintOptions;
    circleOpacity?: number | unknown[];
    glowHoverOpacity?: number;
    glowBlur?: number | unknown[];
    glowHitAreaScale?: number;
    selectionRingColor?: string;
    selectionShadowColor?: string;
    selectionPointStrokeWidth?: number;
    promoteId?: string;
    mapProvider?: string | null;
    useMapTilerPointHelper?: boolean;
    useFeatureStateHover?: boolean;
    /** Shrink point/glow radii when the map container is shorter than the reference height. */
    compactPoints?: boolean;
    /** Explicit embed scale multiplier (overrides height detection). */
    embedPointScale?: number;
    referenceHeightPx?: number;
    /** Max wait for MapTiler async point + glow mount. Default 4000ms. Set 0 in unit tests. */
    layerSetWaitMs?: number;
}
/**
 * Create glow + point + hover + selection layers from app paint config.
 * Apps own feature properties (_color, brand, ratings); waystone owns layer structure and sync.
 */
export declare function createSharedPointLayersFromPaint(options: CreateSharedPointLayersFromPaintOptions): Promise<void>;
