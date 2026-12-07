/**
 * Lifecycle-safe map listeners on ws-map — map.on ergonomics over ws-map-* DOM events.
 */
import type { WsMapClickDetail, WsMapControlClickDetail, WsMapMoveEndDetail } from './map-semantic-events';
export type WsMapListenEvent = 'moveend' | 'click' | 'controlclick';
export type WsMapEventDetailMap = {
    moveend: WsMapMoveEndDetail;
    click: WsMapClickDetail;
    controlclick: WsMapControlClickDetail;
};
export type WsMapEventHandler<E extends WsMapListenEvent> = (detail: WsMapEventDetailMap[E]) => void;
/** Subscribe to a map event on ws-map (backed by ws-map-moveend / ws-map-click). */
export declare function onWsMapEvent<E extends WsMapListenEvent>(element: HTMLElement, event: E, handler: WsMapEventHandler<E>): () => void;
/** Unsubscribe a handler previously passed to onWsMapEvent or ws-map.on. */
export declare function offWsMapEvent<E extends WsMapListenEvent>(element: HTMLElement, event: E, handler: WsMapEventHandler<E>): void;
