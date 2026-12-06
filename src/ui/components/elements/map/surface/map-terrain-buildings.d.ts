/**
 * Map terrain and 3D buildings (Single Responsibility: setup/cleanup terrain and buildings by zoom)
 */
import type { MapInstance } from '../../../../providers/types';
export interface MapTerrainContext {
    getAttribute(name: string): string | null;
    map: MapInstance | null;
    /** Fired after each terrain enable/disable application (setTerrain). */
    afterTerrainUpdate?: () => void;
    /** Fired after `ws-3d-buildings` is added or removed. */
    afterBuildingsUpdate?: () => void;
}
export declare const MAP_3D_BUILDINGS_LAYER_ID = "ws-3d-buildings";
type StyleLayerRef = {
    id: string;
    type?: string;
    source?: string;
};
type StyleSourceRef = {
    type?: string;
};
/** Prefer inserting extrusions under app GeoJSON overlays (places, mesh lines). */
export declare function findBuildingsInsertBeforeLayer(layers: StyleLayerRef[], sources: Record<string, StyleSourceRef>): string | undefined;
/**
 * After 3D terrain or buildings mount, keep GeoJSON venue layers on top and
 * disable depth occlusion (terrain alone does not add `ws-3d-buildings`).
 */
export declare function ensureGeoJsonOverlaysAbove3dBuildings(map: MapInstance | null | undefined): void;
type RasterDemSourceSpec = {
    type: 'raster-dem';
    url?: string;
    tiles?: string[];
    tileSize: number;
    minzoom?: number;
    maxzoom?: number;
};
type RasterSourceSpec = {
    type: 'raster';
    url?: string;
    tiles?: string[];
    tileSize: number;
    minzoom?: number;
    maxzoom?: number;
};
/** MapTiler hand-drawn-hillshade tiles.json maxzoom (requests above this return 400). */
export declare const MAPTILER_HAND_DRAWN_HILLSHADE_MAX_ZOOM = 9;
/** MapTiler terrain-rgb-v2 tiles.json maxzoom. */
export declare const MAPTILER_TERRAIN_RGB_MAX_ZOOM = 14;
/** True for style contour / hillshade layers the terrain toggle should show/hide. */
export declare function isBasemapTerrainChromeLayer(layer: {
    id?: string;
    'source-layer'?: string;
}): boolean;
/**
 * Show/hide basemap contour lines + style hillshade (independent of DEM `setTerrain`).
 * Mapbox Corio keeps these layers visible even after `setTerrain(null)`.
 */
export declare function setBasemapTerrainChromeVisible(map: MapInstance | null | Record<string, unknown>, visible: boolean): void;
/** First raster-dem source id already present in the style (e.g. Corio `mapbox-dem`). */
export declare function findStyleRasterDemSourceId(map: {
    getStyle?: () => {
        sources?: Record<string, {
            type?: string;
        } | undefined>;
    };
}): string | null;
/** Build raster-dem source for MapTiler terrain or MapLibre demo tiles. */
export declare function buildTerrainDemSource(options: {
    provider: string | null;
    apiKey: string | null;
    explicitUrl?: string | null;
}): RasterDemSourceSpec;
/** Build raster source for MapTiler hand-drawn hillshade. */
export declare function buildHillshadeRasterSource(apiKey: string, fallbackUrl: string): RasterSourceSpec;
/**
 * Create zoom handler that toggles 3D terrain. Caller must attach to map.on('zoom', handler) and store handler for cleanup.
 */
export declare function createTerrainZoomHandler(ctx: MapTerrainContext): (() => void) | null;
/**
 * Remove terrain listener and disable terrain.
 */
export declare function cleanupTerrain(map: MapInstance | null, handler: (() => void) | null): void;
/**
 * Create zoom handler that toggles 3D buildings. Caller must attach to map.on('zoom', handler) and store handler for cleanup.
 */
export declare function createBuildingsZoomHandler(ctx: MapTerrainContext): (() => void) | null;
/**
 * Remove buildings listener and layer.
 */
export declare function cleanup3DBuildings(map: MapInstance | null, handler: (() => void) | null): void;
/**
 * Add MapTiler hand-drawn hillshade as a raster overlay (available up to zoom 9).
 * Returns an update function the caller can invoke when the enabled attribute changes.
 */
export declare function setupHillshade(ctx: MapTerrainContext): (() => void) | null;
/**
 * Remove hillshade layer and source.
 */
export declare function cleanupHillshade(map: MapInstance | null): void;
export {};
