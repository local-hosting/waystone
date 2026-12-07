import {
  onMapReadyInContainer,
  onMapUnloadInContainer,
  onMapUnfreezeInContainer,
} from '../../utils/map-utils';
import type { WsMapLifecycleDetail } from './types';

export type WsMapContainerHandlers = {
  onReady?: (detail: WsMapLifecycleDetail) => void | Promise<void>;
  onUnload?: (detail: WsMapLifecycleDetail) => void;
  onUnfreeze?: (detail: WsMapLifecycleDetail) => void | Promise<void>;
};

function toDetail(mapElement: HTMLElement, mapInstance: unknown): WsMapLifecycleDetail {
  return { element: mapElement as WsMapLifecycleDetail['element'], map: mapInstance };
}

/** Subscribe to ws-map lifecycle for maps inside a container (map pool). */
export function bindWsMapContainerLifecycle(
  container: HTMLElement | null,
  handlers: WsMapContainerHandlers
): () => void {
  if (!container) return () => {};

  const unsubs = [
    handlers.onReady
      ? onMapReadyInContainer(container, (el, map) =>
          handlers.onReady?.(toDetail(el, map))
        )
      : undefined,
    handlers.onUnload
      ? onMapUnloadInContainer(container, (el, map) =>
          handlers.onUnload?.(toDetail(el, map))
        )
      : undefined,
    handlers.onUnfreeze
      ? onMapUnfreezeInContainer(container, (el, map) =>
          handlers.onUnfreeze?.(toDetail(el, map))
        )
      : undefined,
  ].filter((fn): fn is () => void => Boolean(fn));

  return () => {
    for (const unsub of unsubs) unsub();
  };
}
