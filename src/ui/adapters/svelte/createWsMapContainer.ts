import { bindWsMapContainerLifecycle } from '../shared/container-lifecycle';
import type { WsMapContainerHandlers } from '../shared/container-lifecycle';

/** Container-scoped ws-map ready / unload / unfreeze (map pool). */
export function createWsMapContainer(handlers: WsMapContainerHandlers) {
  let unbind: (() => void) | null = null;

  return {
    start(container: HTMLElement | null) {
      unbind?.();
      unbind = bindWsMapContainerLifecycle(container, handlers);
    },
    stop() {
      unbind?.();
      unbind = null;
    },
    destroy() {
      this.stop();
    },
  };
}
