import { type MapAttributeToggleControl, type MapAttributeToggleControlOptions } from './create-map-attribute-toggle-control';
export type BuildingsToggleControlOptions = Pick<MapAttributeToggleControlOptions, 'getMapElement' | 'onChange'> & {
    /** Accessible name for the button. */
    label?: string;
};
export type BuildingsToggleControl = MapAttributeToggleControl;
/**
 * IControl toggling `buildings-enabled` on the parent map. Hosts style the icon via
 * `button.ws-ctrl-buildings` / `button.ws-ctrl-buildings-enabled`.
 * Extrusions only render when the map also sets `buildings-min-zoom`.
 */
export declare function createBuildingsToggleControl(options: BuildingsToggleControlOptions): BuildingsToggleControl;
