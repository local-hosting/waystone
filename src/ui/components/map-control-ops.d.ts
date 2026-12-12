/**
 * MapLibre / Mapbox control APIs require `this` = the map instance.
 * Always invoke via `.call(map, …)` — never extract and call unbound.
 */
export type MapWithControls = {
    removeControl?: (control: unknown) => void;
    addControl?: (control: unknown, position: string) => void;
    hasControl?: (control: unknown) => boolean;
    /** MapLibre internal list. Used when `hasControl` is missing. */
    _controls?: unknown[];
    getRoll?: () => number;
};
export declare function mapSupportsAddControl(map: MapWithControls): boolean;
export declare function removeControlFromMap(map: MapWithControls, control: unknown): void;
/** True when this control instance is already in the map's control list. */
export declare function mapHasControl(map: MapWithControls, control: unknown): boolean;
export declare function addControlToMapInstance(map: MapWithControls, control: unknown, position: string): void;
