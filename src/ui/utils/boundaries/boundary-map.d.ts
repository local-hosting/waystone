/** Shared MapLibre helpers for boundary outline layers. */
export type BoundaryMapLike = {
    getStyle?: () => {
        sources?: unknown;
        layers?: Array<{
            id?: string;
        }>;
    } | null;
    getLayer?: (id: string) => unknown;
    getSource?: (id: string) => {
        setData?: (data: GeoJSON.FeatureCollection) => void;
    } | undefined;
    addSource?: (id: string, spec: Record<string, unknown>) => void;
    addLayer?: (layer: Record<string, unknown>, before?: string) => void;
    removeLayer?: (id: string) => void;
    removeSource?: (id: string) => void;
    setPaintProperty?: (layer: string, prop: string, value: unknown) => void;
    setLayoutProperty?: (layer: string, prop: string, value: unknown) => void;
    setLayerZoomRange?: (layerId: string, minZoom: number, maxZoom: number) => void;
};
export declare function isBoundaryMapReady(map: BoundaryMapLike | null | undefined): boolean;
/** MapTiler admin borders — restack above choropleth fills. */
export declare const BASEMAP_CHOROPLETH_STACK_LAYER_IDS: readonly ["Country border", "Disputed border", "Other border", "Other border dash"];
export declare const BASEMAP_STATE_BORDER_LAYER_IDS: readonly ["Other border"];
export declare const BASEMAP_COUNTY_BORDER_LAYER_IDS: readonly ["Other border dash"];
/** Show MapTiler basemap borders — smooth vector tiles, not client geojson-vt. */
export declare function restoreBasemapBorders(map: BoundaryMapLike | null | undefined, options?: {
    stateLineColor?: string;
    countyLineColor?: string;
}): void;
/** State borders from national zoom (MapTiler style default minzoom is 5). */
export declare function extendBasemapStateBorderZoom(map: BoundaryMapLike | null | undefined, minZoom?: number, maxZoom?: number): void;
/** County borders when zoomed in (MapTiler style default minzoom is 8). */
export declare function extendBasemapCountyBorderZoom(map: BoundaryMapLike | null | undefined, minZoom?: number, maxZoom?: number): void;
export declare function applyBasemapStateOutline(map: BoundaryMapLike | null | undefined, lineColor: string): void;
export declare function applyBasemapCountyOutline(map: BoundaryMapLike | null | undefined, lineColor: string, minZoom?: number): void;
/** Hide default basemap borders so custom boundary outlines read clearly. */
export declare function suppressBasemapBorders(map: BoundaryMapLike | null | undefined, layerIds?: readonly string[]): void;
/** True when the style has a ws-layer dataset outline line layer. */
export declare function isBoundaryOutlineLineLayerId(id: string): boolean;
export declare function hasBoundaryOutlineLineLayers(map: BoundaryMapLike | null | undefined): boolean;
/** @deprecated Use restoreBasemapBorders */
export declare const restoreBasemapAdminBorders: typeof restoreBasemapBorders;
/** @deprecated Use isBoundaryOutlineLineLayerId */
export declare const isAdminOutlineLineLayerId: typeof isBoundaryOutlineLineLayerId;
/** @deprecated Use hasBoundaryOutlineLineLayers */
export declare const hasAdminOutlineLineLayers: typeof hasBoundaryOutlineLineLayers;
export declare function assertBoundaryLayerOrder(map: BoundaryMapLike | null | undefined, layerIds: readonly string[], onUnexpected?: (detail: {
    order: readonly string[];
    indices: number[];
}) => void): void;
