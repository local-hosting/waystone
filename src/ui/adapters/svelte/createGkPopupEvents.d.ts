import { type PopupClosedDetail } from '../../lazy-popup';
export type CreateGkPopupEventsOptions = {
    getSourceId: () => string;
    onClearFromOtherMap: () => void;
    onPopupClosed?: (detail: PopupClosedDetail) => void;
};
/** Wire waystone popup coordination events. */
export declare function createGkPopupEvents(options: CreateGkPopupEventsOptions): {
    start(): void;
    refreshSourceId(): void;
    stop(): void;
    destroy(): void;
};
