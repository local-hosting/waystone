import type { WsMapMoveEndDetail } from '../../utils/map-semantic-events';
/** Attach ws-map-moveend listener when map inside container is ready/unfrozen. */
export declare function bindWsMapMoveendLifecycle(container: HTMLElement | null, handler: (detail: WsMapMoveEndDetail) => void): () => void;
/** Document-level fly-to listener scoped by sourceId. */
export { bindWsFlyToBounds, dispatchWsFlyToBounds, WS_FLY_TO_BOUNDS_EVENT } from './fly-to-bounds-events';
export type { WsFlyToBoundsDetail } from './fly-to-bounds-events';
