import type { WsMapLifecycleHandlers } from './types';
/**
 * Subscribe to ws-map lifecycle events on a single map element.
 * Returns teardown — call on unmount or before rebinding a new element.
 */
export declare function bindWsMapLifecycle(element: HTMLElement | null, handlers: WsMapLifecycleHandlers): () => void;
