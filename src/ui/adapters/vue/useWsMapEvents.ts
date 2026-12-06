import { onUnmounted, watch, type Ref } from 'vue';
import {
  bindWsPointLayerEvents,
  type WsPointEventHandlers,
} from '../../utils/map-events';
import type { WsMapElement } from '../shared/types';

export type UseWsMapEventsOptions = {
  mapInstance?: Ref<unknown>;
};

/** Bind ws-point-* events on a ws-map element with automatic cleanup. */
export function useWsMapEvents(
  mapElement: Ref<WsMapElement | null>,
  handlers: WsPointEventHandlers,
  options: UseWsMapEventsOptions = {}
): void {
  let unbind: (() => void) | null = null;

  function cleanup(): void {
    unbind?.();
    unbind = null;
  }

  watch(
    [mapElement, () => options.mapInstance?.value],
    ([element, mapInstance]) => {
      cleanup();
      if (!element) return;
      unbind = bindWsPointLayerEvents(element, handlers, { mapInstance });
    },
    { immediate: true }
  );

  onUnmounted(cleanup);
}
