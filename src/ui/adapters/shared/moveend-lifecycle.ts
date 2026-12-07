import type { WsMapMoveEndDetail } from '../../utils/map-semantic-events';
import { bindWsMapContainerLifecycle } from './container-lifecycle';

/** Attach ws-map-moveend listener when map inside container is ready/unfrozen. */
export function bindWsMapMoveendLifecycle(
  container: HTMLElement | null,
  handler: (detail: WsMapMoveEndDetail) => void
): () => void {
  let unbindMoveend: (() => void) | null = null;

  function wire(element: HTMLElement): void {
    unbindMoveend?.();
    const listener = (event: Event): void => {
      const detail = (event as CustomEvent<WsMapMoveEndDetail>).detail;
      if (!detail || detail.element !== element) return;
      handler(detail);
    };
    element.addEventListener('ws-map-moveend', listener);
    unbindMoveend = () => element.removeEventListener('ws-map-moveend', listener);
  }

  function unwire(): void {
    unbindMoveend?.();
    unbindMoveend = null;
  }

  const unbindContainer = bindWsMapContainerLifecycle(container, {
    onReady: ({ element }) => wire(element as HTMLElement),
    onUnfreeze: ({ element }) => wire(element as HTMLElement),
    onUnload: unwire,
  });

  return () => {
    unwire();
    unbindContainer();
  };
}

/** Document-level fly-to listener scoped by sourceId. */
export { bindWsFlyToBounds, dispatchWsFlyToBounds, WS_FLY_TO_BOUNDS_EVENT } from './fly-to-bounds-events';
export type { WsFlyToBoundsDetail } from './fly-to-bounds-events';
