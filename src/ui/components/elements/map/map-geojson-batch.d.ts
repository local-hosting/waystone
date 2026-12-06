/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapBoundsFlyto } from './map-bounds-flyto';
import type { MapElement } from './map-static-factory';
export declare class MapGeojsonBatch extends MapBoundsFlyto {
    addPointsFromGeoJSON(geojson: GeoJSON.FeatureCollection, options?: {
        color?: string;
        /** Property name to read color from each feature (takes precedence over color option) */
        colorProperty?: string;
        size?: number;
        opacity?: number;
        blur?: number;
        shadow?: boolean;
        shadowColor?: string;
        shadowBlur?: number;
        shadowOpacity?: number;
        glow?: boolean;
        glowColor?: string;
        glowOpacity?: number;
        glowBlur?: number;
        strokeWidth?: number;
        strokeColor?: string;
        idProperty?: string;
        nameProperty?: string;
    }): number;
    /**
     * Add GeoJSON polygon to the map
     * Delegates to PolygonElement.createFromGeoJSON() and appends results
     *
     * @param geojson - GeoJSON Feature or Geometry
     * @param options - Optional styling options
     * @returns Number of polygons added
     */
    addPolygonFromGeoJSON(geojson: GeoJSON.Feature | GeoJSON.Geometry, options?: {
        fillColor?: string;
        fillOpacity?: number;
        strokeColor?: string;
        strokeWidth?: number;
        strokeOpacity?: number;
        visible?: boolean;
        simplify?: boolean;
        maxPoints?: number;
    }): number;
    /**
     * Add multiple polygons from GeoJSON features in a single batch operation
     * More efficient than calling addPolygonFromGeoJSON multiple times
     */
    addPolygonsFromGeoJSONBatch(features: Array<{
        geojson: GeoJSON.Feature | GeoJSON.Geometry;
        options: Parameters<typeof MapElement.prototype.addPolygonFromGeoJSON>[1];
    }>): number;
    /**
     * Update GeoJSON source data in place (avoids flicker from remove/add)
     * @param sourceId - Source ID to update
     * @param data - New GeoJSON FeatureCollection data
     * @returns true if update succeeded, false otherwise
     */
    updateSourceData(sourceId: string, data: GeoJSON.FeatureCollection): boolean;
    /**
     * Build a layer spec with undefined/null omitted.
     * Root cause: MapTiler coalesceChanges does Object.keys/entries on layout/paint;
     * null/undefined throws "Cannot convert undefined or null to object".
     */
    protected _layerSpecWithoutUndefined(layerConfig: Record<string, unknown>, layerId: string, sourceId: string): Record<string, unknown>;
}
