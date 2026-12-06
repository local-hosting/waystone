import { type ComputedRef, type Ref } from 'vue';
import { type WsMapReadyOnceOptions } from '../shared/map-document-events';
export type UseWsMapReadyOnceOptions = Omit<WsMapReadyOnceOptions, 'onReady'> & {
    onReady: (event: Event) => void;
    enabled?: Ref<boolean> | ComputedRef<boolean> | boolean;
};
/** Vue wrapper for first ws-map-ready (with optional filter + timeout). */
export declare function useWsMapReadyOnce(options: UseWsMapReadyOnceOptions): {
    stop: () => void;
    listen: () => void;
};
