import { bindWsPointLayerEvents, type WsPointEventHandlers } from '../../utils/map-events';
import { bindWsMapContainerLifecycle } from './container-lifecycle';
import type { WsMapLifecycleDetail } from './types';

/**
 * Bind ws-point-* handlers for every ws-map inside a container.
 * Rewires on ready + unfreeze; unbinds on unload.
 */
export function bindWsMapPointEventsLifecycle(
  container: HTMLElement | null,
  handlers: WsPointEventHandlers
): () => void {
  let unbindPoint: (() => void) | null = null;

  function wire(detail: WsMapLifecycleDetail): void {
    unbindPoint?.();
    const wsMap = detail.element as HTMLElement;
    unbindPoint = bindWsPointLayerEvents(wsMap, handlers, { targetWsMap: wsMap });
  }

  function unwire(): void {
    unbindPoint?.();
    unbindPoint = null;
  }

  const unbindContainer = bindWsMapContainerLifecycle(container, {
    onReady: wire,
    onUnfreeze: wire,
    onUnload: unwire,
  });

  return () => {
    unwire();
    unbindContainer();
  };
}
