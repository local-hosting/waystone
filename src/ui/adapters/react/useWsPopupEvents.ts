import { useEffect } from 'react';
import {
  onClearPopupsEvent,
  onPopupClosedEvent,
  type PopupClosedDetail,
} from '../../lazy-popup';

export type UseWsPopupEventsOptions = {
  sourceId: string;
  onClearFromOtherMap: () => void;
  onPopupClosed?: (detail: PopupClosedDetail) => void;
};

/** Wire waystone popup coordination events with automatic cleanup. */
export function useWsPopupEvents(options: UseWsPopupEventsOptions): void {
  const { sourceId, onClearFromOtherMap, onPopupClosed } = options;

  useEffect(() => onClearPopupsEvent(sourceId, onClearFromOtherMap), [sourceId, onClearFromOtherMap]);

  useEffect(() => {
    if (!onPopupClosed) return;
    return onPopupClosedEvent(onPopupClosed);
  }, [onPopupClosed]);
}
