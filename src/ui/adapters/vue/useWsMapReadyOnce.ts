import { onUnmounted, unref, watch, type ComputedRef, type Ref } from 'vue';
import {
  onWsMapReadyOnce,
  type WsMapReadyOnceOptions,
} from '../shared/map-document-events';

export type UseWsMapReadyOnceOptions = Omit<WsMapReadyOnceOptions, 'onReady'> & {
  onReady: (event: Event) => void;
  enabled?: Ref<boolean> | ComputedRef<boolean> | boolean;
};

/** Vue wrapper for first ws-map-ready (with optional filter + timeout). */
export function useWsMapReadyOnce(options: UseWsMapReadyOnceOptions) {
  let cleanup: (() => void) | null = null;

  const attach = () => {
    cleanup?.();
    cleanup = onWsMapReadyOnce({
      onReady: options.onReady,
      filter: options.filter,
      timeoutMs: options.timeoutMs,
      target: options.target,
    });
  };

  const stop = () => {
    cleanup?.();
    cleanup = null;
  };

  if (options.enabled !== undefined && typeof options.enabled === 'object') {
    watch(
      () => unref(options.enabled!),
      enabled => {
        if (enabled) attach();
        else stop();
      },
      { immediate: true }
    );
  } else if (options.enabled === false) {
    // no-op
  } else {
    attach();
  }

  onUnmounted(stop);

  return { stop, listen: attach };
}
