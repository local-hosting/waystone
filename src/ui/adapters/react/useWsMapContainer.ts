import { useEffect, useRef } from 'react';
import { bindWsMapContainerLifecycle } from '../shared/container-lifecycle';
import type { WsMapContainerHandlers } from '../shared/container-lifecycle';

/** Container-scoped ws-map ready / unload / unfreeze (map pool). */
export function useWsMapContainer(
  container: HTMLElement | null,
  handlers: WsMapContainerHandlers
): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(
    () =>
      bindWsMapContainerLifecycle(container, {
        onReady: detail => handlersRef.current.onReady?.(detail),
        onUnload: detail => handlersRef.current.onUnload?.(detail),
        onUnfreeze: detail => handlersRef.current.onUnfreeze?.(detail),
      }),
    [container]
  );
}
