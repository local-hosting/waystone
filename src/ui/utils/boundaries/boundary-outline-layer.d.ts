/**
 * Boundary outlines — polygon fill (hit target) + line layer (visual).
 *
 * All ws-layer geo presets (state, county, city, zip) share this stack.
 * Apps supply choropleth fill via mount options (fill color + optional line).
 */
import { type BoundaryMapLike } from './boundary-map';
/** Nearly invisible fill so interactive layers remain queryable. */
export declare const BOUNDARY_OUTLINE_HIT_FILL_OPACITY = 0.01;
export declare const BOUNDARY_OUTLINE_LINE_MIN_ZOOM = 7;
export type BoundaryOutlineSourceOptions = {
    tolerance: number;
    buffer: number;
    maxzoom: number;
};
export type BoundaryOutlineLayerConfig = {
    polygonSourceId: string;
    lineSourceId: string;
    fillLayerId: string;
    lineLayerId: string;
    lineColor: string;
    lineWidth: number | unknown[];
    minzoom?: number;
    /** Zoom at which CDN line paint becomes visible. Default 7. */
    lineMinzoom?: number;
    fillColor?: string | unknown[];
    fillOpacity?: number;
    polygonSourceOptions?: BoundaryOutlineSourceOptions;
    lineSourceOptions?: BoundaryOutlineSourceOptions;
};
export declare function removeBoundaryOutlineLayer(map: BoundaryMapLike | null | undefined, config: Pick<BoundaryOutlineLayerConfig, 'polygonSourceId' | 'lineSourceId' | 'fillLayerId' | 'lineLayerId'>): void;
export declare function applyBoundaryOutlineLinePaint(map: BoundaryMapLike | null | undefined, config: Pick<BoundaryOutlineLayerConfig, 'lineLayerId' | 'lineColor' | 'lineWidth' | 'lineMinzoom' | 'minzoom'>): void;
export declare function refreshBoundaryOutlineData(map: BoundaryMapLike | null | undefined, polygons: GeoJSON.FeatureCollection, config: Pick<BoundaryOutlineLayerConfig, 'polygonSourceId' | 'lineSourceId'>): GeoJSON.FeatureCollection | null;
export declare function addBoundaryOutlineLayer(map: BoundaryMapLike, polygons: GeoJSON.FeatureCollection, config: BoundaryOutlineLayerConfig, beforeLayerId?: string): GeoJSON.FeatureCollection;
export declare const STATE_BOUNDARY_OUTLINE_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
export declare const COUNTY_BOUNDARY_OUTLINE_SOURCE_OPTIONS: {
    readonly tolerance: 2;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
export declare const ZIP_BOUNDARY_OUTLINE_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
