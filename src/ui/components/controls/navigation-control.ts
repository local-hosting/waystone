/**
 * Navigation Control Component
 *
 * Provides zoom and compass controls for map navigation
 *
 * Usage:
 * <ws-control-navigation position="top-right" show-compass="true" show-zoom="true"></ws-control-navigation>
 */

import { BaseControl } from '../base-control';
import { resolveNavigationShowCompass } from '../../utils/resolve-navigation-show-compass';

export class NavigationControlElement extends BaseControl {
  static observedAttributes = ['position', 'show-compass', 'show-zoom'];

  protected getDefaultPosition(): string {
    return 'top-right';
  }

  protected async createControl(): Promise<any> {
    const provider = this.getUIProvider();
    const hasShowCompass = this.hasAttribute('show-compass');
    const showCompass = resolveNavigationShowCompass(
      hasShowCompass,
      this.getBooleanAttribute('show-compass', true),
    );
    const options = {
      showCompass,
      showZoom: this.getBooleanAttribute('show-zoom', true),
    };

    return provider.createControl('navigation', options);
  }

  protected handleAttributeChange(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    this.handleRecreateableAttributeChange(
      name,
      oldValue,
      newValue,
      ['show-compass', 'show-zoom'],
      { 'show-compass': true, 'show-zoom': true }
    );
  }
}

// Register custom element
if (!customElements.get('ws-control-navigation')) {
  customElements.define('ws-control-navigation', NavigationControlElement);
}
