/**
 * GeoJSON source options for MapLibre vector tiling (geojson-vt).
 */
/** State / city outline sources — crisp rings, low feature count. */
export declare const BOUNDARY_LINE_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 0;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/**
 * Polygon boundary sources (fill layers only). Outline layers use
 * `polygonsToBoundaryLines` + `BOUNDARY_LINE_GEOJSON_SOURCE_OPTIONS`.
 */
export declare const STATE_BOUNDARY_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** Polygon county sources (fill layers only). */
export declare const COUNTY_BOUNDARY_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 2;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** Polygon ZIP sources (fill layers only). */
export declare const ZIP_BOUNDARY_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** @deprecated Use STATE_BOUNDARY_GEOJSON_SOURCE_OPTIONS */
export declare const ADMIN_STATE_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** @deprecated Use COUNTY_BOUNDARY_GEOJSON_SOURCE_OPTIONS */
export declare const ADMIN_COUNTY_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 2;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** @deprecated Use ZIP_BOUNDARY_GEOJSON_SOURCE_OPTIONS */
export declare const ADMIN_ZIP_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 1;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** Choropleth / region polygon sources (dissolved regions). */
export declare const CHOROPLETH_BOUNDARY_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 0;
    readonly buffer: 256;
    readonly maxzoom: 14;
};
/** Point-only GeoJSON sources (ws-point main/hover/selection). Zero tolerance keeps sibling sources aligned at high zoom. */
export declare const POINT_GEOJSON_SOURCE_OPTIONS: {
    readonly tolerance: 0;
};
/** Read the first Point geometry from a MapLibre GeoJSON source payload. */
export declare function readFirstPointCoordinatesFromGeoJsonSource(source: {
    _data?: GeoJSON.FeatureCollection;
    _geojson?: GeoJSON.FeatureCollection;
    data?: GeoJSON.FeatureCollection;
} | null | undefined): [number, number] | null;
