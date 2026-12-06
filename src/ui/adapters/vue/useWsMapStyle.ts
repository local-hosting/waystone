import { watch, type ComputedRef, type Ref } from 'vue';
import type { WsMapElement } from '../shared/types';

/** Keep ws-map map-style attribute in sync with a reactive style id/url. */
export function useWsMapStyle(
  mapElement: Ref<WsMapElement | null>,
  mapStyle: Ref<string> | ComputedRef<string>
): void {
  watch(
    mapStyle,
    style => {
      mapElement.value?.setAttribute?.('map-style', style);
    },
    { immediate: true }
  );
}
