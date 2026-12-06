export type MapAttributeToggleControlOptions = {
    /** Parent `ws-map` (or host that owns the toggled attributes). */
    getMapElement: () => HTMLElement | null;
    /** Fired after the map attributes are updated. */
    onChange?: (enabled: boolean) => void;
    /** Accessible name for the button. */
    label: string;
    /** Boolean attributes written together; the first is the source of truth. */
    attributes: readonly [string, ...string[]];
    /** Button class while off. */
    offClass: string;
    /** Button class while on. */
    onClass: string;
};
export type MapAttributeToggleControl = {
    onAdd: (_map: unknown) => HTMLElement;
    onRemove: () => void;
    /** Sync pressed state from the map element (e.g. after host sets attrs). */
    syncFromMap: () => void;
};
/**
 * IControl (Mapbox / MapLibre) icon button that flips boolean attributes on the
 * parent map: `maplibregl-ctrl-group` > `button` > `maplibregl-ctrl-icon`.
 */
export declare function createMapAttributeToggleControl(options: MapAttributeToggleControlOptions): MapAttributeToggleControl;
