import { describe, expect, it, vi } from 'vitest';
import { createWsPopupEvents } from '../../../../adapters/svelte/createWsPopupEvents';
import { dispatchClearPopupsEvent } from '../../../../lazy-popup';

describe('createWsPopupEvents', () => {
  it('clears popups from other maps only', () => {
    const onClear = vi.fn();
    const events = createWsPopupEvents({
      getSourceId: () => 'denver',
      onClearFromOtherMap: onClear,
    });

    events.start();
    dispatchClearPopupsEvent('denver');
    expect(onClear).not.toHaveBeenCalled();

    dispatchClearPopupsEvent('chicago');
    expect(onClear).toHaveBeenCalledTimes(1);

    events.destroy();
  });
});
