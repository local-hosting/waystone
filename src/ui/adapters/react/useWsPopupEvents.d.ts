import { type PopupClosedDetail } from '../../lazy-popup';
export type UseWsPopupEventsOptions = {
    sourceId: string;
    onClearFromOtherMap: () => void;
    onPopupClosed?: (detail: PopupClosedDetail) => void;
};
/** Wire waystone popup coordination events with automatic cleanup. */
export declare function useWsPopupEvents(options: UseWsPopupEventsOptions): void;
