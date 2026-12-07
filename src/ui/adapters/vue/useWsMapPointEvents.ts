import { onUnmounted, watch, type Ref } from 'vue';
import type { WsPointEventHandlers } from '../../utils/map-events';
import { bindWsMapPointEventsLifecycle } from '../shared/point-events-lifecycle';

/** Lifecycle-aware ws-point-* binding for maps inside a container (pool-safe). */
export function useWsMapPointEvents(
  containerRef: Ref<HTMLElement | null>,
  handlers: WsPointEventHandlers
): void {
  let unbind: (() => void) | null = null;

  function cleanup(): void {
    unbind?.();
    unbind = null;
  }

  watch(
    containerRef,
    container => {
      cleanup();
      unbind = bindWsMapPointEventsLifecycle(container, handlers);
    },
    { immediate: true }
  );

  onUnmounted(cleanup);
}
