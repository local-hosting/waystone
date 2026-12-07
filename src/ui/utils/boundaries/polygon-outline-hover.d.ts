import { type MapWithFeatureState } from '../map-surface/feature-state-hover';
export declare const POLYGON_HOVER_PROMOTE_ID = "wsHoverId";
export declare const POLYGON_HOVER_LABEL_KEY = "wsHoverLabel";
export type PolygonOutlineHoverOptions = {
    sourceId: string;
    lineColor?: string;
    fillOpacity?: number;
    fillHoverOpacity?: number;
    lineOpacity?: number;
    lineHoverOpacity?: number;
    promoteId?: string;
    idProperties?: string[];
    labelProperties?: string[];
    hover?: boolean;
    tooltip?: boolean;
    sourceOptions?: Record<string, unknown>;
    beforeLayerId?: string;
};
type OutlineLayerIds = {
    sourceId: string;
    fillLayerId: string;
    lineLayerId: string;
};
export declare function preparePolygonOutlineGeoJson(geojson: GeoJSON.Feature | GeoJSON.FeatureCollection, options?: Pick<PolygonOutlineHoverOptions, 'promoteId' | 'idProperties' | 'labelProperties'>): GeoJSON.FeatureCollection;
export declare function wirePolygonOutlineHover(map: MapWithLayers, options: Pick<PolygonOutlineHoverOptions, 'sourceId' | 'promoteId' | 'tooltip' | 'hover'>): () => void;
type MapWithLayers = MapWithFeatureState & {
    getSource?: (id: string) => {
        setData?: (data: GeoJSON.FeatureCollection) => void;
    } | undefined;
    addSource?: (id: string, source: Record<string, unknown>) => void;
    addLayer?: (layer: Record<string, unknown>, before?: string) => void;
    getLayer?: (id: string) => unknown;
    on?: (event: string, layerId: string, handler: (...args: never[]) => void) => void;
    off?: (event: string, layerId: string, handler: (...args: never[]) => void) => void;
};
export declare function upsertPolygonOutlineLayer(map: MapWithLayers, geojson: GeoJSON.Feature | GeoJSON.FeatureCollection, options: PolygonOutlineHoverOptions): OutlineLayerIds;
export {};
