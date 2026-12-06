/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapControlsApi } from './map-controls-api';
export declare class MapElement extends MapControlsApi {
    static create(options?: {
        id?: string;
        lat?: number | string;
        lng?: number | string;
        zoom?: number | string;
        minZoom?: number | string;
        maxZoom?: number | string;
        pitch?: number | string;
        maxPitch?: number | string;
        bearing?: number | string;
        mapStyle?: string;
        provider?: string;
        apiKey?: string;
        interactive?: boolean;
        autoHideControls?: boolean;
        lazy?: boolean | string;
        attributes?: Record<string, string>;
        styles?: Partial<CSSStyleDeclaration>;
    }): MapElement;
    /**
     * Create a MapElement with controls in one call
     * Convenience factory that combines create() with addControls()
     * @param options - Map creation options (same as create())
     * @param controls - Array of control configurations to add
     * @returns New MapElement instance with controls added
     */
    static createWithControls(options?: Parameters<typeof MapElement.create>[0], controls?: Array<{
        type: string;
        position?: string;
        attributes?: Record<string, string>;
    }>): MapElement;
    /**
     * Add features from a GeoJSON FeatureCollection
     * Automatically handles points, polygons, and polylines
     * @param geojson - GeoJSON FeatureCollection
     * @param options - Styling and behavior options
     * @returns Object with counts of each feature type added
     */
    addFeaturesFromGeoJSON(geojson: GeoJSON.FeatureCollection, options?: {
        points?: {
            color?: string;
            size?: number;
            opacity?: number;
            blur?: number;
            shadow?: boolean;
            shadowColor?: string;
            shadowBlur?: number;
            shadowOpacity?: number;
            strokeWidth?: number;
            strokeColor?: string;
            idProperty?: string;
            nameProperty?: string;
        };
        polygons?: {
            fillColor?: string;
            fillOpacity?: number;
            strokeColor?: string;
            strokeWidth?: number;
            strokeOpacity?: number;
            visible?: boolean;
            simplify?: boolean;
            maxPoints?: number;
        };
        polylines?: {
            color?: string;
            width?: number;
            opacity?: number;
        };
    }): {
        points: number;
        polygons: number;
        polylines: number;
    };
}
