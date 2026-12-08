/**
 * Buildings Control Component
 *
 * Toggle 3D building extrusions via parent `ws-map` `buildings-enabled`.
 * Requires `buildings-min-zoom` on the map for extrusions to render.
 *
 * Usage:
 * <ws-control-buildings position="bottom-left"></ws-control-buildings>
 *
 * Dispatches bubbling `change` with `detail: { enabled: boolean }` after toggle.
 */

import { BaseControl } from '../base-control';
import { createBuildingsToggleControl } from './create-buildings-toggle-control';
import { waystoneMapSupports } from '../../utils/map-features';

export class BuildingsControlElement extends BaseControl {
  static observedAttributes = ['position'];

  protected getDefaultPosition(): string {
    return 'bottom-right';
  }

  protected async createControl(): Promise<ReturnType<typeof createBuildingsToggleControl> | null> {
    if (!this.map || !waystoneMapSupports(this.map, 'buildings3d', this.mapElement)) return null;
    return createBuildingsToggleControl({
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

if (!customElements.get('ws-control-buildings')) {
  customElements.define('ws-control-buildings', BuildingsControlElement);
}
