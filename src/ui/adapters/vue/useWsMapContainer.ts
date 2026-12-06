import { onUnmounted, watch, type Ref } from 'vue';
import { bindWsMapContainerLifecycle } from '../shared/container-lifecycle';
import type { WsMapContainerHandlers } from '../shared/container-lifecycle';

/** Container-scoped ws-map ready / unload / unfreeze (map pool). */
export function useWsMapContainer(
  containerRef: Ref<HTMLElement | null>,
  handlers: WsMapContainerHandlers
): void {
  let unbind: (() => void) | null = null;

  watch(
    containerRef,
    container => {
      unbind?.();
      unbind = bindWsMapContainerLifecycle(container, handlers);
    },
    { immediate: true }
  );

  onUnmounted(() => {
    unbind?.();
    unbind = null;
  });
}
