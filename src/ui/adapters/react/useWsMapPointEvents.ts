import { useEffect, useRef } from 'react';
import type { WsPointEventHandlers } from '../../utils/map-events';
import { bindWsMapPointEventsLifecycle } from '../shared/point-events-lifecycle';

/** Lifecycle-aware ws-point-* binding for maps inside a container (pool-safe). */
export function useWsMapPointEvents(
  container: HTMLElement | null,
  handlers: WsPointEventHandlers
): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    return bindWsMapPointEventsLifecycle(container, {
      onClick: detail => handlersRef.current.onClick?.(detail),
      onBackgroundClick: detail => handlersRef.current.onBackgroundClick?.(detail),
      onHover: detail => handlersRef.current.onHover?.(detail),
      onHoverEnd: detail => handlersRef.current.onHoverEnd?.(detail),
      onFocus: event => handlersRef.current.onFocus?.(event),
      onBlur: event => handlersRef.current.onBlur?.(event),
    });
  }, [container]);
}
