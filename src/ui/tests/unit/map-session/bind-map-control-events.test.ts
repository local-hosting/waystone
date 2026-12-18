import { describe, expect, it, vi } from 'vitest';
import { bindMapControlEvents } from '../../../map-session/controls/bind-map-control-events';

describe('bindMapControlEvents', () => {
  it('delivers button actions, toggles, and clicks to host callbacks', () => {
    const element = document.createElement('ws-map');
    const onAction = vi.fn();
    const onToggle = vi.fn();
    const onClick = vi.fn();
    const onLayerClick = vi.fn();
    const unbind = bindMapControlEvents({
      element,
      onAction,
      onToggle,
      onClick,
      onLayerClick,
    });

    element.dispatchEvent(new CustomEvent('action', {
      detail: { id: 'save' },
      bubbles: true,
    }));
    element.dispatchEvent(new CustomEvent('change', {
      detail: { toggle: 'savedScope', enabled: false },
      bubbles: true,
    }));
    element.dispatchEvent(new CustomEvent('ws-map-click', {
      detail: { lngLat: { lng: -74, lat: 40.7 }, map: null, element },
    }));
    element.dispatchEvent(new CustomEvent('ws-layer-click', {
      detail: { lngLat: { lng: -73, lat: 41 } },
      bubbles: true,
    }));

    expect(onAction).toHaveBeenCalledWith({ id: 'save' });
    expect(onToggle).toHaveBeenCalledWith({ toggle: 'savedScope', enabled: false });
    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({
      lngLat: { lng: -74, lat: 40.7 },
    }));
    expect(onLayerClick).toHaveBeenCalledWith({ lngLat: { lng: -73, lat: 41 } });

    unbind();
    element.dispatchEvent(new CustomEvent('action', { detail: { id: 'snap' } }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});