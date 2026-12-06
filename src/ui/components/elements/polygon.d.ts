/**
 * Polygon Component
 *
 * Displays polygon shapes on the map
 *
 * Usage:
 * <ws-polygon points="[[40.7,-74],[40.8,-74],[40.8,-73.9]]" fill-color="#ff0000"></ws-polygon>
 */
import { MapChildElement } from '../map-child-element';
export interface PolygonOptions {
    points: number[][];
    fillColor?: string;
    fillOpacity?: number;
    strokeColor?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
    visible?: boolean;
    interactive?: boolean;
    /** Layer ID to insert polygon before (ensures z-ordering). If not provided, auto-detects first circle layer. */
    beforeLayerId?: string;
}
export declare class PolygonElement extends MapChildElement {
    static observedAttributes: string[];
    private sourceId;
    private layerId;
    private strokeLayerId;
    private _propPoints?;
    private _propFillColor?;
    private _propFillOpacity?;
    private _propStrokeColor?;
    private _propStrokeWidth?;
    private _propStrokeOpacity?;
    private _propVisible?;
    private _propInteractive?;
    private _propBeforeLayerId?;
    /**
     * Apply stored create options as properties (not attributes)
     * This avoids JSDOM's buggy setAttribute for custom elements
     */
    protected applyCreateOptions(options: PolygonOptions): void;
    connectedCallback(): Promise<void>;
    protected onMapReady(): Promise<void>;
    /** Re-add polygon layers after map style change only when overlays were dropped. */
    protected onStyleLoad(): void;
    /**
     * Find the layer ID to insert polygon layers before.
     * Priority: 1) explicit beforeLayerId option, 2) first circle layer found.
     * This ensures polygons render below points (markers, etc.).
     */
    private findFirstPointLayer;
    private createPolygon;
    protected handleAttributeChange(name: string, oldValue: string | null, newValue: string | null): void;
    updateFillStyle(): void;
    private updateStrokeStyle;
    protected onMapUnload(): void;
    disconnectedCallback(): void;
    getBounds(): {
        minLng: number;
        minLat: number;
        maxLng: number;
        maxLat: number;
    } | null;
    fitBounds(options?: unknown): void;
    /**
     * Factory method to create and configure a polygon element
     * @param options - Polygon configuration options
     * @returns Configured polygon element
     */
    static create(options: PolygonOptions): PolygonElement;
    /**
     * Create polygon elements from GeoJSON Feature or Geometry
     * @param geojson - GeoJSON Feature or Geometry with Polygon/MultiPolygon
     * @param options - Optional styling options
     * @returns Array of configured polygon elements
     */
    static createFromGeoJSON(geojson: GeoJSON.Feature | GeoJSON.Geometry, options?: {
        fillColor?: string;
        fillOpacity?: number;
        strokeColor?: string;
        strokeWidth?: number;
        strokeOpacity?: number;
        visible?: boolean;
        simplify?: boolean;
        maxPoints?: number;
    }): PolygonElement[];
}
