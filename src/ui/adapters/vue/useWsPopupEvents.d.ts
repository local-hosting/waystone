import { type ComputedRef, type Ref } from 'vue';
import { type PopupClosedDetail } from '../../lazy-popup';
export type UseWsPopupEventsOptions = {
    /** This map/card identifier (e.g. market slug). Ignores own clear events. */
    sourceId: Ref<string> | ComputedRef<string>;
    /** Called when another map dispatches ws-clear-all-popups. */
    onClearFromOtherMap: () => void;
    /** Called when any ws-popup-closed fires (filter in handler if needed). */
    onPopupClosed?: (detail: PopupClosedDetail) => void;
};
/** Wire waystone popup coordination events with automatic cleanup. */
export declare function useWsPopupEvents(options: UseWsPopupEventsOptions): void;
