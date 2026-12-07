import type { WsPointEventHandlers } from '../../utils/map-events';
/** Lifecycle-aware ws-point-* binding; teardown from onDestroy. */
export declare function createWsMapPointEvents(getContainer: () => HTMLElement | null, handlers: WsPointEventHandlers): () => void;
