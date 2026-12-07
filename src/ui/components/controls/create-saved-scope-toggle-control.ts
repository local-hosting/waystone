import {
  createMapAttributeToggleControl,
  type MapAttributeToggleControl,
  type MapAttributeToggleControlOptions,
} from './create-map-attribute-toggle-control';

export type SavedScopeToggleControlOptions = Pick<
  MapAttributeToggleControlOptions,
  'getMapElement' | 'onChange'
> & {
  /** Accessible name for the button. */
  label?: string;
};

export type SavedScopeToggleControl = MapAttributeToggleControl;

/**
 * IControl toggling `saved-scope-enabled` on the parent map. Hosts style the icon via
 * `button.ws-ctrl-saved-scope` / `button.ws-ctrl-saved-scope-enabled`.
 */
export function createSavedScopeToggleControl(
  options: SavedScopeToggleControlOptions
): SavedScopeToggleControl {
  return createMapAttributeToggleControl({
    ...options,
    label: options.label ?? 'Saved location scope',
    attributes: ['saved-scope-enabled'],
    offClass: 'ws-ctrl-saved-scope',
    onClass: 'ws-ctrl-saved-scope-enabled',
  });
}