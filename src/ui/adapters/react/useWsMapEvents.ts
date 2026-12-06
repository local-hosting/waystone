import { useEffect, useRef } from 'react';
import {
  bindWsPointLayerEvents,
  type WsPointEventHandlers,
} from '../../utils/map-events';
import type { WsMapElement } from '../shared/types';

export type UseWsMapEventsOptions = {
  mapInstance?: unknown;
};

/** Bind ws-point-* events on a ws-map element with automatic cleanup. */
export function useWsMapEvents(
  mapElement: WsMapElement | null,
  handlers: WsPointEventHandlers,
  options: UseWsMapEventsOptions = {}
): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!mapElement) return;
    return bindWsPointLayerEvents(
      mapElement,
      {
        onClick: (detail) => handlersRef.current.onClick?.(detail),
        onBackgroundClick: (detail) => handlersRef.current.onBackgroundClick?.(detail),
        onHover: (detail) => handlersRef.current.onHover?.(detail),
        onHoverEnd: (detail) => handlersRef.current.onHoverEnd?.(detail),
        onFocus: (event) => handlersRef.current.onFocus?.(event),
        onBlur: (event) => handlersRef.current.onBlur?.(event),
      },
      { mapInstance: options.mapInstance }
    );
  }, [mapElement, options.mapInstance]);
}
