/**
 * Geodesic circle polygons and optional fill layers around a map point.
 */
import type { MapInstance } from '../../providers/types';
export interface GeodesicRadiusRingSpec {
    miles: number;
    fillColor?: string;
    fillOpacity?: number;
}
export interface GeodesicRadiusRingLayerIds {
    sourceId: string;
    fillLayerId: string;
}
/**
 * Generate a GeoJSON polygon ring (circle) around a center point.
 * Uses the haversine destination formula for geodesic accuracy.
 */
export declare function reachPolygonsForPoints(points: GeoJSON.FeatureCollection, radiusMeters: number, steps?: number): GeoJSON.FeatureCollection;
export declare function generateGeodesicCirclePolygon(lng: number, lat: number, radiusMeters: number, steps?: number): [number, number][];
export declare function getGeodesicRadiusRingLayerIds(scopeId: string, miles: number): GeodesicRadiusRingLayerIds;
/**
 * Pre-create geodesic radius ring sources + fill layers (once, with empty data).
 */
export declare function ensureGeodesicRadiusRingLayers(map: MapInstance, scopeId: string, rings: readonly GeodesicRadiusRingSpec[], options?: {
    beforeLayerId?: string;
    ringSteps?: number;
}): void;
/** Update all geodesic radius ring polygons for a scope (or clear them). */
export declare function updateGeodesicRadiusRingData(map: MapInstance, scopeId: string, rings: readonly GeodesicRadiusRingSpec[], coords: {
    lng: number;
    lat: number;
} | null, ringSteps?: number): void;
