import type { MapAttributeToggleControl } from './create-map-attribute-toggle-control';
import { createStackedMapAttributeTogglesControl } from './create-stacked-map-attribute-toggles-control';

export type LayerTogglesControlOptions = {
  getMapElement: () => HTMLElement | null;
  onChange?: (toggle: 'terrain' | 'savedScope' | 'innerH3' | 'outerH3', enabled: boolean) => void;
};

const TERRAIN_SPEC = {
  id: 'terrain',
  label: '3D terrain',
  attributes: ['terrain-enabled', 'hillshade-enabled'] as const,
  offClass: 'maplibregl-ctrl-terrain',
  onClass: 'maplibregl-ctrl-terrain-enabled',
};

const SAVED_SCOPE_SPEC = {
  id: 'savedScope',
  label: 'Saved location scope',
  attributes: ['saved-scope-enabled'] as const,
  offClass: 'ws-ctrl-saved-scope',
  onClass: 'ws-ctrl-saved-scope-enabled',
};

const INNER_H3_SPEC = {
  id: 'innerH3',
  label: 'Inner H3',
  attributes: ['h3-inner-enabled'] as const,
  offClass: 'ws-ctrl-inner-h3',
  onClass: 'ws-ctrl-inner-h3-enabled',
};

const OUTER_H3_SPEC = {
  id: 'outerH3',
  label: 'Outer H3',
  attributes: ['h3-outer-enabled'] as const,
  offClass: 'ws-ctrl-outer-h3',
  onClass: 'ws-ctrl-outer-h3-enabled',
};

/** Terrain + saved scope + inner/outer H3 in one MapLibre ctrl-group. */
export function createLayerTogglesControl(options: LayerTogglesControlOptions): MapAttributeToggleControl {
  return createStackedMapAttributeTogglesControl({
    getMapElement: options.getMapElement,
    toggles: [TERRAIN_SPEC, SAVED_SCOPE_SPEC, INNER_H3_SPEC, OUTER_H3_SPEC],
    onChange: (id, enabled) => {
      if (id === 'terrain' || id === 'savedScope' || id === 'innerH3' || id === 'outerH3') {
        options.onChange?.(id, enabled);
      }
    },
  });
}