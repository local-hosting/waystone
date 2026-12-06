import { type PopupClosedDetail } from '../../lazy-popup';
export type UseGkPopupEventsOptions = {
    sourceId: string;
    onClearFromOtherMap: () => void;
    onPopupClosed?: (detail: PopupClosedDetail) => void;
};
/** Wire waystone popup coordination events with automatic cleanup. */
export declare function useGkPopupEvents(options: UseGkPopupEventsOptions): void;
