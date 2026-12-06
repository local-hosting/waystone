/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapGeojsonBatch } from './map-geojson-batch';
export declare class MapSourceLayers extends MapGeojsonBatch {
    upsertSourceLayer(sourceId: string, layerId: string, sourceData: GeoJSON.FeatureCollection, layerConfig: {
        type: string;
        paint?: Record<string, unknown>;
        layout?: Record<string, unknown>;
        filter?: unknown[];
        [key: string]: unknown;
    }, beforeId?: string): boolean;
    /**
     * Remove source and its associated layers
     * @param sourceId - Source ID to remove
     * @returns true if removal succeeded, false otherwise
     */
    removeSourceAndLayers(sourceId: string): boolean;
    /**
     * Set visibility for a single layer
     * @param layerId - Layer ID
     * @param visible - Whether layer should be visible
     * @returns true if operation succeeded, false otherwise
     */
    setLayerVisibility(layerId: string, visible: boolean): boolean;
    /**
     * Set visibility for multiple layers at once
     * @param layerIds - Array of layer IDs
     * @param visible - Whether layers should be visible
     */
    setLayersVisibility(layerIds: string[], visible: boolean): void;
    /**
     * Check if a layer exists on the map
     * @param layerId - Layer ID to check
     * @returns true if layer exists, false otherwise
     */
    hasLayer(layerId: string): boolean;
    /**
     * Check if a source exists on the map
     * @param sourceId - Source ID to check
     * @returns true if source exists, false otherwise
     */
    hasSource(sourceId: string): boolean;
    /**
     * Get GeoJSON data from a source
     * Handles both _data and _geojson internal properties
     * @param sourceId - Source ID
     * @returns GeoJSON FeatureCollection data or null if not found
     */
    getSourceData(sourceId: string): GeoJSON.FeatureCollection | null;
    /**
     * Find a feature by ID in a source
     * @param sourceId - Source ID to search
     * @param featureId - Feature ID to find (checks properties.id, properties.slug, etc.)
     * @param idProperties - Optional array of property names to check for ID (default: ['id', 'slug'])
     * @returns Feature if found, null otherwise
     */
    findFeatureById(sourceId: string, featureId: string, idProperties?: string[]): GeoJSON.Feature | null;
    /**
     * Get full feature properties from source
     * MapLibre may return limited properties from queryRenderedFeatures,
     * so this looks up the full feature from the source
     * @param sourceId - Source ID
     * @param partialProperties - Partial properties from queryRenderedFeatures
     * @param idProperties - Optional array of property names to check for ID
     * @returns Full feature properties or partial if not found
     */
    getFullFeatureProperties(sourceId: string, partialProperties: Record<string, unknown>, idProperties?: string[]): Record<string, unknown>;
    /**
     * Move the selection ring on a shared point layer (from createSharedPointLayers).
     * @param sourceId - Base source ID used when creating the shared point layers
     * @param featureId - Feature id to select, or null to clear
     * @param lngLat - Optional coordinates; when omitted, resolved from source data
     * @param idProperties - Property names to match featureId in source features
     */
    setSelectedPoint(sourceId: string, featureId: string | null, lngLat?: {
        lng: number;
        lat: number;
    } | null, idProperties?: string[]): boolean;
    /**
     * Read the current shared-point selection for a source (ring + tracked id).
     */
    getSelectedPoint(sourceId: string): {
        featureId: string;
        lngLat: {
            lng: number;
            lat: number;
        };
    } | null;
    /**
     * Clear shared-point selection. When sourceId is omitted, clears all tracked sources on this map.
     */
    clearSelectedPoint(sourceId?: string): boolean;
    protected pointCoordsFromFeature(feature: GeoJSON.Feature | null): {
        lng: number;
        lat: number;
    } | null;
    /**
     * @deprecated For shared point layers (createSharedPointLayers), use setSelectedPoint()
     * which moves the dedicated selection ring without mutating point source data.
     *
     * Legacy: update selection state in a GeoJSON source by setting __selected on features.
     * @param sourceId - Source ID to update
     * @param selectedId - Feature ID to select (null to clear selection)
     * @param selectionProperty - Property name to use for selection (default: '__selected')
     * @param idProperties - Optional array of property names to check for ID
     * @returns true if update was successful
     */
    updateFeatureSelection(sourceId: string, selectedId: string | null, selectionProperty?: string, idProperties?: string[]): boolean;
    /**
     * Update layer filter expression
     * Universal method to apply MapLibre filter expressions to layers
     * @param layerId - Layer ID
     * @param filterExpression - MapLibre filter expression
     * @returns true if update succeeded, false otherwise
     */
    setLayerFilter(layerId: string, filterExpression: unknown[]): boolean;
}
