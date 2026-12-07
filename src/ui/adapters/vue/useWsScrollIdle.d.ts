declare function startScrollIdleListeners(): void;
declare function stopScrollIdleListeners(): void;
/**
 * Shared scroll-idle ref for deferring map mounts during scroll (e.g. card grids).
 * Host calls start()/stop() when a shared scroll context mounts (e.g. map collection).
 */
export declare function useWsScrollIdle(idleMs?: number): {
    isScrollIdle: Readonly<import("vue").Ref<boolean, boolean>>;
    start: typeof startScrollIdleListeners;
    stop: typeof stopScrollIdleListeners;
};
export {};
