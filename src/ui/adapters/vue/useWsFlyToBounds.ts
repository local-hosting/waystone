import { onUnmounted, watch, type Ref } from 'vue';
import { bindWsFlyToBounds, type WsFlyToBoundsDetail } from '../shared/fly-to-bounds-events';

export function useWsFlyToBounds(
  sourceId: Ref<string>,
  onFly: (detail: WsFlyToBoundsDetail) => void
): void {
  let unbind: (() => void) | null = null;

  watch(
    sourceId,
    id => {
      unbind?.();
      unbind = bindWsFlyToBounds(id, onFly);
    },
    { immediate: true }
  );

  onUnmounted(() => {
    unbind?.();
    unbind = null;
  });
}

export { dispatchWsFlyToBounds } from '../shared/fly-to-bounds-events';
