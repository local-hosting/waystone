import { useEffect, useRef } from 'react';
import {
  onWsMapReadyOnce,
  type WsMapReadyOnceOptions,
} from '../shared/map-document-events';

export type UseWsMapReadyOnceOptions = WsMapReadyOnceOptions & {
  enabled?: boolean;
};

/** React wrapper for first ws-map-ready (with optional filter + timeout). */
export function useWsMapReadyOnce(options: UseWsMapReadyOnceOptions): void {
  const { enabled = true, onReady, filter, timeoutMs, target } = options;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    if (!enabled) return;
    return onWsMapReadyOnce({
      onReady: event => onReadyRef.current(event),
      filter,
      timeoutMs,
      target,
    });
  }, [enabled, filter, timeoutMs, target]);
}
