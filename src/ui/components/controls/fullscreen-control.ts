/**
 * Fullscreen Control Component
 *
 * Computer/display fullscreen via the Fullscreen API (not in-app layout expand).
 *
 * Usage:
 * <ws-control-fullscreen position="top-right"></ws-control-fullscreen>
 * <ws-control-fullscreen container=".map-shell" position="bottom-right"></ws-control-fullscreen>
 */

import { BaseControl } from '../base-control';
import { resolveFullscreenContainer } from './resolve-fullscreen-container';

export class FullscreenControlElement extends BaseControl {
  static observedAttributes = ['position', 'container'];

  protected getDefaultPosition(): string {
    return 'top-right';
  }

  protected async createControl(): Promise<any> {
    const provider = this.getUIProvider();
    const container = resolveFullscreenContainer(this.getAttribute('container'), this);

    return provider.createControl('fullscreen', {
      container,
    });
  }

  protected handleAttributeChange(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    this.handleRecreateableAttributeChange(name, oldValue, newValue, ['container']);
  }
}

// Register custom element
if (!customElements.get('ws-control-fullscreen')) {
  customElements.define('ws-control-fullscreen', FullscreenControlElement);
}
