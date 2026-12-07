/**
 * Terrain Control Component
 *
 * Toggle 3D terrain + hillshade via parent `ws-map` attributes.
 * Uses MapLibre terrain button chrome (`maplibregl-ctrl-terrain` + icon).
 *
 * Does **not** call MapTiler `enableTerrain()` — that loads tiles.json without a
 * key through the geo proxy and 403s. Waystone DEM setup uses proxy-safe tile URLs.
 *
 * Usage:
 * <ws-control-terrain position="bottom-right"></ws-control-terrain>
 *
 * Dispatches bubbling `change` with `detail: { enabled: boolean }` after toggle.
 */
import { BaseControl } from '../base-control';
import { createTerrainToggleControl } from './create-terrain-toggle-control';
export declare class TerrainControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<ReturnType<typeof createTerrainToggleControl>>;
}
