/**
 * Semantic ws-map events from MapLibre (moveend, background click).
 */

type MapLike = {
  on?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
  off?: (event: string, layerOrHandler?: unknown, handler?: unknown) => void;
  getBounds?: () => unknown;
  getContainer?: () => HTMLElement;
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

export type WsMapControlClickDetail = {
  action?: string;
  button: HTMLButtonElement;
  map: unknown;
  element: HTMLElement;
  originalEvent: Event;
};

function resolveControlAction(button: HTMLButtonElement): string | undefined {
  const dataAction = button.getAttribute('data-action-id')?.trim();
  if (dataAction) return dataAction;

  const ariaLabel = button.getAttribute('aria-label')?.trim();
  if (ariaLabel) return ariaLabel;

  const title = button.title?.trim();
  if (title) return title;

  for (const className of button.classList) {
    if (
      className.startsWith('ws-ctrl-') ||
      className.startsWith('maplibregl-ctrl-') ||
      className.startsWith('mapboxgl-ctrl-')
    ) {
      return className;
    }
  }
  return undefined;
}

/** Dispatch map camera, background click, and control button click semantic events. */
export function bindWsMapSemanticEvents(
  mapElement: HTMLElement,
  map: MapLike
): () => void {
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

  const container = map.getContainer?.();
  const onControlClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('button');
    if (!button) return;
    if (!button.closest('.maplibregl-control-container, .mapboxgl-control-container')) return;

    mapElement.dispatchEvent(
      new CustomEvent<WsMapControlClickDetail>('ws-map-control-click', {
        detail: {
          action: resolveControlAction(button),
          button,
          map,
          element: mapElement,
          originalEvent: event,
        },
        bubbles: true,
        cancelable: true,
      })
    );
  };

  map.on?.('moveend', onMoveEnd);
  map.on?.('click', onClick);
  container?.addEventListener('click', onControlClick);

  return () => {
    map.off?.('moveend', onMoveEnd);
    map.off?.('click', onClick);
    container?.removeEventListener('click', onControlClick);
  };
}
