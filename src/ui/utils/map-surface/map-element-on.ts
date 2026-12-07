/**
 * Lifecycle-safe map listeners on ws-map — map.on ergonomics over ws-map-* DOM events.
 */

import type {
  WsMapClickDetail,
  WsMapControlClickDetail,
  WsMapMoveEndDetail,
} from './map-semantic-events';

export type WsMapListenEvent = 'moveend' | 'click' | 'controlclick';

export type WsMapEventDetailMap = {
  moveend: WsMapMoveEndDetail;
  click: WsMapClickDetail;
  controlclick: WsMapControlClickDetail;
};

export type WsMapEventHandler<E extends WsMapListenEvent> = (
  detail: WsMapEventDetailMap[E]
) => void;

const DOM_EVENT_BY_MAP_EVENT: Record<WsMapListenEvent, string> = {
  moveend: 'ws-map-moveend',
  click: 'ws-map-click',
  controlclick: 'ws-map-control-click',
};

const handlerWrappers = new WeakMap<object, EventListener>();

function domEventFor(event: WsMapListenEvent): string {
  return DOM_EVENT_BY_MAP_EVENT[event];
}

function listenerFor<E extends WsMapListenEvent>(
  handler: WsMapEventHandler<E>
): EventListener {
  const existing = handlerWrappers.get(handler as object);
  if (existing) return existing;

  const wrapper: EventListener = (event: Event) => {
    handler((event as CustomEvent<WsMapEventDetailMap[E]>).detail);
  };
  handlerWrappers.set(handler as object, wrapper);
  return wrapper;
}

/** Subscribe to a map event on ws-map (backed by ws-map-moveend / ws-map-click). */
export function onWsMapEvent<E extends WsMapListenEvent>(
  element: HTMLElement,
  event: E,
  handler: WsMapEventHandler<E>
): () => void {
  const listener = listenerFor(handler);
  element.addEventListener(domEventFor(event), listener);
  return () => offWsMapEvent(element, event, handler);
}

/** Unsubscribe a handler previously passed to onWsMapEvent or ws-map.on. */
export function offWsMapEvent<E extends WsMapListenEvent>(
  element: HTMLElement,
  event: E,
  handler: WsMapEventHandler<E>
): void {
  const listener = handlerWrappers.get(handler as object);
  if (!listener) return;
  element.removeEventListener(domEventFor(event), listener);
}
