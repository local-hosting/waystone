/**
 * Day and clock for the map that owns this control.
 *
 * <ws-control-clock position="top-left"></ws-control-clock>
 */

import { BaseControl } from '../base-control';
import { createClockControl, type ClockControl, type ClockMap } from './create-clock-control';

type MapHost = HTMLElement & { getMap?: () => ClockMap | null };

export class ClockControlElement extends BaseControl {
  static observedAttributes = ['position', 'map'];

  private hostedClock: ClockControl | null = null;
  private hostedMap: MapHost | null = null;
  private onHostedMapReady: (() => void) | null = null;

  protected getDefaultPosition(): string {
    return 'top-left';
  }

  override async connectedCallback(): Promise<void> {
    const mapId = this.getAttribute('map');
    if (mapId && !this.closest('ws-map')) {
      if (this.isInitialized) return;
      this.isInitialized = true;
      this.mountBesideMap(mapId);
      return;
    }
    await super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this.unbindHostedMap();
    this.hostedClock?.onRemove();
    this.hostedClock = null;
    super.disconnectedCallback();
  }

  protected async createControl(): Promise<ReturnType<typeof createClockControl>> {
    return createClockControl({
      owner: () => this.mapElement ?? this.closest('ws-map') ?? this,
    });
  }

  private mountBesideMap(mapId: string): void {
    const mapElement = document.getElementById(mapId);
    if (!(mapElement instanceof HTMLElement)) {
      requestAnimationFrame(() => {
        if (this.isConnected) this.mountBesideMap(mapId);
      });
      return;
    }
    const host = mapElement as MapHost;
    this.hostedMap = host;
    this.mapElement = host;
    this.onHostedMapReady = () => this.paintHostedClock(host);
    host.addEventListener('ws-map-ready', this.onHostedMapReady);
    this.paintHostedClock(host);
  }

  private paintHostedClock(host: MapHost): void {
    const live = host.getMap?.();
    if (!live?.getContainer) return;
    this.hostedClock?.onRemove();
    this.hostedClock = createClockControl({ owner: () => host });
    const root = this.hostedClock.onAdd(live);
    if (!root.isConnected) this.replaceChildren(root);
  }

  private unbindHostedMap(): void {
    if (this.hostedMap && this.onHostedMapReady) {
      this.hostedMap.removeEventListener('ws-map-ready', this.onHostedMapReady);
    }
    this.hostedMap = null;
    this.onHostedMapReady = null;
  }
}

if (!customElements.get('ws-control-clock')) {
  customElements.define('ws-control-clock', ClockControlElement);
}
