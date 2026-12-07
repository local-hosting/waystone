import type { WsMapContainerHandlers } from '../shared/container-lifecycle';
/** Container-scoped ws-map ready / unload / unfreeze (map pool). */
export declare function createWsMapContainer(handlers: WsMapContainerHandlers): {
    start(container: HTMLElement | null): void;
    stop(): void;
    destroy(): void;
};
