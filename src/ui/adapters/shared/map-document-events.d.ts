/** Document-level ws-map event subscriptions. */
export declare function onWsMapReadyDocument(handler: (event: Event) => void, target?: EventTarget): () => void;
export type WsMapReadyOnceOptions = {
    onReady: (event: Event) => void;
    filter?: (event: Event) => boolean;
    timeoutMs?: number;
    target?: EventTarget;
};
/** First matching ws-map-ready (optional timeout fallback). */
export declare function onWsMapReadyOnce(options: WsMapReadyOnceOptions): () => void;
