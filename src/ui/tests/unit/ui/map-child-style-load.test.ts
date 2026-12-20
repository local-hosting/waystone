/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { MapChildElement } from '../../../components/map-child-element';

class ProbeChild extends MapChildElement {
  loads = 0;
  protected override onStyleLoad(): void {
    this.loads += 1;
  }
}

describe('map child style load', () => {
  it('does not re-apply style after the child disconnects', async () => {
    if (!customElements.get('probe-child')) customElements.define('probe-child', ProbeChild);
    const map = document.createElement('ws-map');
    const child = document.createElement('probe-child') as ProbeChild;
    map.append(child);
    document.body.append(map);
    await Promise.resolve();
    map.dispatchEvent(new Event('ws-map-style-load'));
    child.remove();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(child.loads).toBe(0);
    map.remove();
    vi.restoreAllMocks();
  });
});
