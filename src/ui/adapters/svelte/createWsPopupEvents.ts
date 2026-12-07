import {
  onClearPopupsEvent,
  onPopupClosedEvent,
  type PopupClosedDetail,
} from '../../lazy-popup';

export type CreateWsPopupEventsOptions = {
  getSourceId: () => string;
  onClearFromOtherMap: () => void;
  onPopupClosed?: (detail: PopupClosedDetail) => void;
};

/** Wire waystone popup coordination events. */
export function createWsPopupEvents(options: CreateWsPopupEventsOptions) {
  let unbindClear: (() => void) | null = null;
  let unbindClosed: (() => void) | null = null;

  return {
    start() {
      this.stop();
      unbindClear = onClearPopupsEvent(options.getSourceId(), options.onClearFromOtherMap);
      if (options.onPopupClosed) {
        unbindClosed = onPopupClosedEvent(options.onPopupClosed);
      }
    },
    refreshSourceId() {
      unbindClear?.();
      unbindClear = onClearPopupsEvent(options.getSourceId(), options.onClearFromOtherMap);
    },
    stop() {
      unbindClear?.();
      unbindClear = null;
      unbindClosed?.();
      unbindClosed = null;
    },
    destroy() {
      this.stop();
    },
  };
}
