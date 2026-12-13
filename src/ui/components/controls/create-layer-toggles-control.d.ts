import type { MapAttributeToggleControl } from './create-map-attribute-toggle-control';
export type LayerTogglesControlOptions = {
    getMapElement: () => HTMLElement | null;
    onChange?: (toggle: 'terrain' | 'savedScope', enabled: boolean) => void;
};
/** Terrain + saved database H3 region (inner + outer) in one MapLibre ctrl-group. */
export declare function createLayerTogglesControl(options: LayerTogglesControlOptions): MapAttributeToggleControl;
