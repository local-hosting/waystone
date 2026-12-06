/**
 * Tear down waystone / MapTiler terrain and hillshade on a flat map.
 */
export declare const WAYSTONE_TERRAIN_SOURCE_IDS: readonly ["ws-terrain-dem", "maptiler-terrain"];
export declare const WAYSTONE_HILLSHADE_LAYER_ID = "ws-hillshade-layer";
export declare const WAYSTONE_HILLSHADE_SOURCE_ID = "ws-hillshade";
/** Keep the map flat (zero pitch, no 3D relief). */
export declare function flattenMapView(map: unknown): void;
/** Tear down DEM + hillshade so terrain-rgb tiles are not fetched. */
export declare function disableMapTerrain(map: unknown): void;
type TerrainWsMap = HTMLElement & {
    getMap?: () => unknown;
};
/** ws-map attributes only — safe before the map instance finishes style load. */
export declare function applyMapTerrainOffAttributes(wsMap: TerrainWsMap | null | undefined): void;
/** Ensure ws-map attributes and the live map instance keep terrain off. */
export declare function disableMapTerrainOnElement(wsMap: TerrainWsMap | null | undefined): void;
/** Re-apply teardown when MapTiler enables terrain after load/pitch changes. */
export declare function bindMapTerrainGuard(map: unknown): () => void;
export declare function unbindMapTerrainGuard(map: unknown): void;
export {};
