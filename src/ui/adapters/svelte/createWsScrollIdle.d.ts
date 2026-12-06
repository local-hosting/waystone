export type WsScrollIdleState = {
    isScrollIdle: boolean;
};
/** Shared scroll-idle store for deferring map mounts during scroll. */
export declare function createWsScrollIdle(idleMs?: number): {
    subscribe: (subscriber: import("./subscribe").Subscriber<WsScrollIdleState>) => () => void;
    get: () => WsScrollIdleState;
    start(): void;
    stop(): void;
    destroy(): void;
};
