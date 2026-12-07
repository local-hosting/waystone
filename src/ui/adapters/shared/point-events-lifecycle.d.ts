import { type WsPointEventHandlers } from '../../utils/map-events';
/**
 * Bind ws-point-* handlers for every ws-map inside a container.
 * Rewires on ready + unfreeze; unbinds on unload.
 */
export declare function bindWsMapPointEventsLifecycle(container: HTMLElement | null, handlers: WsPointEventHandlers): () => void;
