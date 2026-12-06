import type { WsMapLifecycleDetail } from './types';
export type WsMapContainerHandlers = {
    onReady?: (detail: WsMapLifecycleDetail) => void | Promise<void>;
    onUnload?: (detail: WsMapLifecycleDetail) => void;
    onUnfreeze?: (detail: WsMapLifecycleDetail) => void | Promise<void>;
};
/** Subscribe to ws-map lifecycle for maps inside a container (map pool). */
export declare function bindWsMapContainerLifecycle(container: HTMLElement | null, handlers: WsMapContainerHandlers): () => void;
