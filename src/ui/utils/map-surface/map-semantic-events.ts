/**
 * Semantic ws-map events from MapLibre (moveend, background click).
 */

type MapLike = {
  on?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
  off?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
  getBounds?: () => unknown;
};

export type WsMapMoveEndDetail = {
  map: unknown;
  element: HTMLElement;
  bounds?: unknown;
};

export type WsMapClickDetail = {
  lngLat?: { lng: number; lat: number };
  map: unknown;
  element: HTMLElement;
  originalEvent?: Event;
};

/** Dispatch ws-map-moveend and ws-map-click from a MapLibre map instance. */
export function bindWsMapSemanticEvents(
  mapElement: HTMLElement,
  map: MapLike
): () => void {
  if (!map?.on) return () => {};

  const onMoveEnd = (): void => {
    mapElement.dispatchEvent(
      new CustomEvent<WsMapMoveEndDetail>('ws-map-moveend', {
        detail: {
          map,
          element: mapElement,
          bounds: map.getBounds?.(),
        },
        bubbles: true,
      })
    );
  };

  const onClick = (e: { lngLat?: { lng: number; lat: number }; originalEvent?: Event }): void => {
    mapElement.dispatchEvent(
      new CustomEvent<WsMapClickDetail>('ws-map-click', {
        detail: {
          lngLat: e.lngLat,
          map,
          element: mapElement,
          originalEvent: e.originalEvent,
        },
        bubbles: true,
        cancelable: true,
      })
    );
  };

  map.on('moveend', onMoveEnd);
  map.on('click', onClick);

  return () => {
    map.off?.('moveend', onMoveEnd);
    map.off?.('click', onClick);
  };
}
