import { type MapAttributeToggleControl, type MapAttributeToggleControlOptions } from './create-map-attribute-toggle-control';
export type SavedScopeToggleControlOptions = Pick<MapAttributeToggleControlOptions, 'getMapElement' | 'onChange'> & {
    /** Accessible name for the button. */
    label?: string;
};
export type SavedScopeToggleControl = MapAttributeToggleControl;
/**
 * IControl toggling `saved-scope-enabled` on the parent map. Hosts style the icon via
 * `button.ws-ctrl-saved-scope` / `button.ws-ctrl-saved-scope-enabled`.
 */
export declare function createSavedScopeToggleControl(options: SavedScopeToggleControlOptions): SavedScopeToggleControl;
