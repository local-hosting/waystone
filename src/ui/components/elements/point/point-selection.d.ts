/**
 * Point selection visual: ring + shadow layers (Single Responsibility)
 */
export interface ApplySelectedVisualOptions {
    /** Match focus halo to the point fill (defaults to --ws-focus-shadow-color). */
    pointColor?: string;
    /** Point outline width (px); ring sits outside this edge. */
    strokeWidth?: number;
}
export interface SelectedLayers {
    layerId: string;
    shadowLayerId: string;
    sourceId: string;
}
/** Minimal map interface for selection layer add/remove; MapInstance is cast at call site. */
export type PointSelectionMapLike = {
    getSource?: (id: string) => unknown;
    getLayer?: (id: string) => unknown;
    addSource: (id: string, spec: {
        type: string;
        data: GeoJSON.FeatureCollection;
    }) => void;
    removeSource: (id: string) => void;
    addLayer: (spec: object, beforeId?: string) => void;
    removeLayer: (id: string) => void;
};
/**
 * Add selected-state source and layers (ring + shadow). Caller must clear existing selection first.
 * Returns the selected layer ids/source to store, or null on error.
 */
export declare function applySelectedVisual(map: PointSelectionMapLike | null, layerId: string, sourceId: string, size: number, mapElement: HTMLElement, feature: GeoJSON.Feature, options?: ApplySelectedVisualOptions): SelectedLayers | null;
/**
 * Remove selection layers and source. Safe to call with null selectedLayers.
 */
export declare function clearSelectedVisual(map: PointSelectionMapLike | null, selectedLayers: SelectedLayers | null): void;
