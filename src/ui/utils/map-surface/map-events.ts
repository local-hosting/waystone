/**
 * ws-map shared point layer event wiring — framework-agnostic.
 */

export interface WsPointEventDetail {
  lngLat?: { lng: number; lat: number };
  features?: Array<{
    id?: string | number;
    properties?: Record<string, unknown>;
    geometry?: { type?: string; coordinates?: number[] };
  }>;
  sourceId?: string;
  map?: unknown;
  /** ws-map element that dispatched the event (preferred for routing). */
  element?: HTMLElement;
}

/** `ws-map-click` that hit no shared-point marker. */
export interface WsBackgroundClickDetail {
  lngLat?: { lng: number; lat: number };
  map?: unknown;
  element?: HTMLElement;
  originalEvent?: Event;
}

export interface WsPointEventHandlers {
  onClick?: (detail: WsPointEventDetail) => void | Promise<void>;
  /** Map clicked off every marker — e.g. clear the selection. */
  onBackgroundClick?: (detail: WsBackgroundClickDetail) => void;
  onHover?: (detail: WsPointEventDetail) => void;
  onHoverEnd?: (detail: WsPointEventDetail) => void;
  onFocus?: (event: Event) => void;
  onBlur?: (event: Event) => void;
}

function detailFromEvent(event: Event): WsPointEventDetail {
  return ((event as CustomEvent).detail ?? {}) as WsPointEventDetail;
}

/** True when the event belongs to this ws-map (element identity beats map ref). */
export function eventMatchesWsMap(
  detail: WsPointEventDetail,
  wsMap: HTMLElement | null | undefined
): boolean {
  if (!wsMap) return false;
  if (detail.element) return detail.element === wsMap;
  if (!detail.map) return true;
  const ourMap = (wsMap as { getMap?: () => unknown }).getMap?.();
  return !ourMap || detail.map === ourMap;
}

function matchesMap(detail: WsPointEventDetail, mapInstance: unknown | undefined): boolean {
  if (mapInstance == null) return true;
  return detail.map === mapInstance;
}

/** Bind ws-point-* events on a ws-map element; returns teardown. */
export function bindWsPointLayerEvents(
  wsMap: HTMLElement,
  handlers: WsPointEventHandlers,
  options: { mapInstance?: unknown; targetWsMap?: HTMLElement } = {}
): () => void {
  const { mapInstance, targetWsMap } = options;

  function shouldHandle(detail: WsPointEventDetail): boolean {
    if (targetWsMap) return eventMatchesWsMap(detail, targetWsMap);
    return matchesMap(detail, mapInstance);
  }

  // MapLibre fires the map click and the marker-layer click in either order — wait a
  // macrotask, then treat the map click as background only if no marker claimed it.
  const pointClickEvents = new WeakSet<Event>();
  const pendingBackground = new Set<ReturnType<typeof setTimeout>>();

  const onClick = (e: Event) => {
    const detail = detailFromEvent(e);
    if (!shouldHandle(detail)) return;
    const originalEvent = (detail as WsBackgroundClickDetail).originalEvent;
    if (originalEvent) pointClickEvents.add(originalEvent);
    void handlers.onClick?.(detail);
  };
  const onMapClick = (e: Event) => {
    if (!handlers.onBackgroundClick) return;
    const detail = ((e as CustomEvent).detail ?? {}) as WsBackgroundClickDetail;
    if (!shouldHandle(detail)) return;
    const timer = setTimeout(() => {
      pendingBackground.delete(timer);
      if (detail.originalEvent && pointClickEvents.has(detail.originalEvent)) return;
      handlers.onBackgroundClick?.(detail);
    }, 0);
    pendingBackground.add(timer);
  };
  const onHover = (e: Event) => {
    const detail = detailFromEvent(e);
    if (!shouldHandle(detail)) return;
    handlers.onHover?.(detail);
  };
  const onHoverEnd = (e: Event) => {
    const detail = detailFromEvent(e);
    if (!shouldHandle(detail)) return;
    handlers.onHoverEnd?.(detail);
  };
  const onFocus = (e: Event) => handlers.onFocus?.(e);
  const onBlur = (e: Event) => handlers.onBlur?.(e);

  wsMap.addEventListener('ws-point-click', onClick);
  wsMap.addEventListener('ws-map-click', onMapClick);
  wsMap.addEventListener('ws-point-hover', onHover);
  wsMap.addEventListener('ws-point-hover-end', onHoverEnd);
  wsMap.addEventListener('ws-point-focus', onFocus);
  wsMap.addEventListener('ws-point-blur', onBlur);

  return () => {
    wsMap.removeEventListener('ws-point-click', onClick);
    wsMap.removeEventListener('ws-map-click', onMapClick);
    for (const timer of pendingBackground) clearTimeout(timer);
    pendingBackground.clear();
    wsMap.removeEventListener('ws-point-hover', onHover);
    wsMap.removeEventListener('ws-point-hover-end', onHoverEnd);
    wsMap.removeEventListener('ws-point-focus', onFocus);
    wsMap.removeEventListener('ws-point-blur', onBlur);
  };
}

export interface DebouncedHoverStateHandlers {
  onHover?: (payload: WsPointEventDetail, sourceId: string) => void;
  onHoverEnd?: () => void;
  hoverDebounceMs?: number;
}

/** Generic debounced hover state for shared point layers. */
export function createDebouncedHoverState(handlers: DebouncedHoverStateHandlers = {}) {
  let hoverTimeout: ReturnType<typeof setTimeout> | null = null;
  let current: { lng: number; lat: number } | null = null;
  const debounceMs = handlers.hoverDebounceMs ?? 0;

  function clearHoverTimeout(): void {
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      hoverTimeout = null;
    }
  }

  function onHover(payload: WsPointEventDetail, sourceId: string): void {
    const features = payload.features;
    if (!features?.length) {
      onHoverEnd();
      return;
    }

    const coords = payload.lngLat;
    if (!coords) {
      onHoverEnd();
      return;
    }

    if (current && current.lat === coords.lat && current.lng === coords.lng) {
      return;
    }

    current = { lng: coords.lng, lat: coords.lat };
    clearHoverTimeout();

    if (debounceMs <= 0) {
      handlers.onHover?.(payload, sourceId);
      return;
    }

    hoverTimeout = setTimeout(() => {
      hoverTimeout = null;
      handlers.onHover?.(payload, sourceId);
    }, debounceMs);
  }

  function onHoverEnd(): void {
    clearHoverTimeout();
    current = null;
    handlers.onHoverEnd?.();
  }

  function cleanup(): void {
    onHoverEnd();
  }

  return { onHover, onHoverEnd, cleanup };
}
