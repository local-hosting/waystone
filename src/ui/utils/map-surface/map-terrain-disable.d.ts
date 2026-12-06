/**
 * Tear down waystone / MapTiler terrain and hillshade on a flat map.
 */
export declare const WAYSTONE_TERRAIN_SOURCE_IDS: readonly ["gk-terrain-dem", "maptiler-terrain"];
export declare const WAYSTONE_HILLSHADE_LAYER_ID = "gk-hillshade-layer";
export declare const WAYSTONE_HILLSHADE_SOURCE_ID = "gk-hillshade";
/** Keep the map flat (zero pitch, no 3D relief). */
export declare function flattenMapView(map: unknown): void;
/** Tear down DEM + hillshade so terrain-rgb tiles are not fetched. */
export declare function disableMapTerrain(map: unknown): void;
type TerrainGkMap = HTMLElement & {
    getMap?: () => unknown;
};
/** gk-map attributes only — safe before the map instance finishes style load. */
export declare function applyMapTerrainOffAttributes(gkMap: TerrainGkMap | null | undefined): void;
/** Ensure gk-map attributes and the live map instance keep terrain off. */
export declare function disableMapTerrainOnElement(gkMap: TerrainGkMap | null | undefined): void;
/** Re-apply teardown when MapTiler enables terrain after load/pitch changes. */
export declare function bindMapTerrainGuard(map: unknown): () => void;
export declare function unbindMapTerrainGuard(map: unknown): void;
export {};
