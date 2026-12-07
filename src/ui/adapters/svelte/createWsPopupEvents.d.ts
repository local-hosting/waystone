import { type PopupClosedDetail } from '../../lazy-popup';
export type CreateWsPopupEventsOptions = {
    getSourceId: () => string;
    onClearFromOtherMap: () => void;
    onPopupClosed?: (detail: PopupClosedDetail) => void;
};
/** Wire waystone popup coordination events. */
export declare function createWsPopupEvents(options: CreateWsPopupEventsOptions): {
    start(): void;
    refreshSourceId(): void;
    stop(): void;
    destroy(): void;
};
