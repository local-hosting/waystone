import { describe, expect, it, vi } from 'vitest';
import { bindDocumentEvents } from '../../../../adapters/shared/document-events';

describe('bindDocumentEvents', () => {
  it('registers listeners and removes them on cleanup', () => {
    const listener = vi.fn();
    const unbind = bindDocumentEvents([
      { type: 'ws-map-freeze', listener },
      { type: 'ws-map-stuck', listener, target: window },
    ]);

    document.dispatchEvent(new CustomEvent('ws-map-freeze'));
    window.dispatchEvent(new CustomEvent('ws-map-stuck'));
    expect(listener).toHaveBeenCalledTimes(2);

    unbind();
    document.dispatchEvent(new CustomEvent('ws-map-freeze'));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
