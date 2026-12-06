declare function startScrollIdleListeners(): void;
declare function stopScrollIdleListeners(): void;
/** Shared scroll-idle state for deferring map mounts during scroll (e.g. card grids). */
export declare function useWsScrollIdle(): {
    isScrollIdle: boolean;
    start: typeof startScrollIdleListeners;
    stop: typeof stopScrollIdleListeners;
};
export {};
