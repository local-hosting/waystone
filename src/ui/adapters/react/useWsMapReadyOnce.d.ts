import { type WsMapReadyOnceOptions } from '../shared/map-document-events';
export type UseWsMapReadyOnceOptions = WsMapReadyOnceOptions & {
    enabled?: boolean;
};
/** React wrapper for first ws-map-ready (with optional filter + timeout). */
export declare function useWsMapReadyOnce(options: UseWsMapReadyOnceOptions): void;
