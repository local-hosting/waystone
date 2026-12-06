/**
 * Layer click/hover interactions: setup and teardown (Single Responsibility)
 */
import type { MapEvent } from '../../../providers/types';
export interface LayerClickEventDetail {
    feature: GeoJSON.Feature;
    lngLat: {
        lng: number;
        lat: number;
    };
    layerId: string;
    sourceId: string;
    originalEvent: MouseEvent | TouchEvent;
}
export interface LayerMouseEnterEventDetail {
    feature: GeoJSON.Feature;
    lngLat: {
        lng: number;
        lat: number;
    };
    layerId: string;
    sourceId: string;
}
export interface LayerMouseLeaveEventDetail {
    layerId: string;
    sourceId: string;
}
export interface LayerInteractionsState {
    currentHoveredFeatureId: string | number | null;
    hoveredFeatureId: string | number | null;
}
type RenderedMapFeature = {
    id?: string | number;
    geometry?: GeoJSON.Geometry;
    properties?: Record<string, unknown>;
};
type MapLike = {
    on(event: string, handler: (e: MapEvent) => void): void;
    on(event: string, handler: () => void): void;
    off(event: string, handler: (e: MapEvent) => void): void;
    off(event: string, handler: () => void): void;
    queryRenderedFeatures?(point: {
        x: number;
        y: number;
    }, options?: {
        layers: string[];
    }): RenderedMapFeature[];
    getCanvas?(): HTMLCanvasElement | undefined;
    setFeatureState?(state: {
        source: string;
        id: string | number;
    }, props: {
        hover: boolean;
    }): void;
};
export interface LayerInteractionsContext {
    map: MapLike;
    layerId: string;
    sourceId: string;
    queryLayers: string[];
    hoverState: boolean;
    cursor: string;
    state: LayerInteractionsState;
    dispatchClick: (detail: LayerClickEventDetail) => void;
    dispatchMouseEnter: (detail: LayerMouseEnterEventDetail) => void;
    dispatchMouseLeave: (detail: LayerMouseLeaveEventDetail) => void;
    element: HTMLElement;
}
export declare function mapRenderedFeatureToGeoJson(feature: RenderedMapFeature): GeoJSON.Feature;
/**
 * Register click, mousemove, mouseleave on map and ws-map-unload on element.
 * Returns a teardown function that unregisters listeners and clears hover state.
 */
export declare function setupLayerInteractions(ctx: LayerInteractionsContext): () => void;
export {};
