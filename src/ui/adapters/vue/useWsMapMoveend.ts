import { onUnmounted, watch, type Ref } from 'vue';
import type { WsMapMoveEndDetail } from '../../utils/map-semantic-events';
import { bindWsMapMoveendLifecycle } from '../shared/moveend-lifecycle';

export function useWsMapMoveend(
  containerRef: Ref<HTMLElement | null>,
  handler: (detail: WsMapMoveEndDetail) => void
): void {
  let unbind: (() => void) | null = null;

  watch(
    containerRef,
    container => {
      unbind?.();
      unbind = bindWsMapMoveendLifecycle(container, handler);
    },
    { immediate: true }
  );

  onUnmounted(() => {
    unbind?.();
    unbind = null;
  });
}
