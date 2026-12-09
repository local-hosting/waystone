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
import { waystoneMapSupports } from '../../utils/map-features';

export class TerrainControlElement extends BaseControl {
  static observedAttributes = ['position'];

  protected getDefaultPosition(): string {
    return 'bottom-right';
  }

  protected async createControl(): Promise<ReturnType<typeof createTerrainToggleControl> | null> {
    if (!this.map || !waystoneMapSupports(this.map, 'terrain', this.mapElement)) return null;
    return createTerrainToggleControl({
      getMapElement: () => this.mapElement,
      onChange: (enabled) => {
        this.dispatchEvent(
          new CustomEvent('change', {
            detail: { enabled },
            bubbles: true,
            composed: true,
          })
        );
      },
    });
  }
}

if (!customElements.get('ws-control-terrain')) {
  customElements.define('ws-control-terrain', TerrainControlElement);
}
