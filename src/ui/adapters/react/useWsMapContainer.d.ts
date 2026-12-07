import type { WsMapContainerHandlers } from '../shared/container-lifecycle';
/** Container-scoped ws-map ready / unload / unfreeze (map pool). */
export declare function useWsMapContainer(container: HTMLElement | null, handlers: WsMapContainerHandlers): void;
