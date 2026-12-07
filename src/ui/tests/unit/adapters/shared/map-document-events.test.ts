import { describe, expect, it, vi } from 'vitest';
import { onWsMapReadyOnce } from '../../../../adapters/shared/map-document-events';

describe('onWsMapReadyOnce', () => {
  it('fires once and respects filter', () => {
    const onReady = vi.fn();
    const stop = onWsMapReadyOnce({
      filter: e => (e.target as HTMLElement)?.id === 'wanted',
      onReady,
    });
    document.dispatchEvent(new CustomEvent('ws-map-ready', { bubbles: true }));
    expect(onReady).not.toHaveBeenCalled();
    const el = document.createElement('ws-map');
    el.id = 'wanted';
    document.body.appendChild(el);
    el.dispatchEvent(new CustomEvent('ws-map-ready', { bubbles: true }));
    expect(onReady).toHaveBeenCalledTimes(1);
    el.dispatchEvent(new CustomEvent('ws-map-ready', { bubbles: true }));
    expect(onReady).toHaveBeenCalledTimes(1);
    stop();
  });
});
