import { type WsMapReadyOnceOptions } from '../shared/map-document-events';
export type CreateWsMapReadyOnceOptions = WsMapReadyOnceOptions & {
    getEnabled?: () => boolean;
};
/** First ws-map-ready (optional filter + timeout). */
export declare function createWsMapReadyOnce(options: CreateWsMapReadyOnceOptions): {
    start(): void;
    stop(): void;
    destroy(): void;
};
