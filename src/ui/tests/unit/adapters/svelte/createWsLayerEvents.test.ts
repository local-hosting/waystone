import { describe, expect, it, vi } from 'vitest';
import { createWsLayerEvents } from '../../../../adapters/svelte/createWsLayerEvents';

describe('createWsLayerEvents', () => {
  it('binds handlers on matching descendant layer', () => {
    const root = document.createElement('div');
    const layer = document.createElement('ws-layer');
    layer.setAttribute('dataset', 'state');
    root.appendChild(layer);

    const onClick = vi.fn();
    const events = createWsLayerEvents(
      () => root,
      'ws-layer[dataset="state"]',
      { 'ws-layer-click': onClick }
    );

    events.bind();
    layer.dispatchEvent(new CustomEvent('ws-layer-click', { detail: { id: 'co' } }));
    expect(onClick).toHaveBeenCalledTimes(1);

    events.stop();
    layer.dispatchEvent(new CustomEvent('ws-layer-click', { detail: { id: 'ut' } }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
