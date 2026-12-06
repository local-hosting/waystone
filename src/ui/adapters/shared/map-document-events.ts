/** Document-level ws-map event subscriptions. */

export function onWsMapReadyDocument(
  handler: (event: Event) => void,
  target: EventTarget = document
): () => void {
  if (typeof document === 'undefined') return () => {};
  const listener = handler as EventListener;
  target.addEventListener('ws-map-ready', listener);
  return () => target.removeEventListener('ws-map-ready', listener);
}

export type WsMapReadyOnceOptions = {
  onReady: (event: Event) => void;
  filter?: (event: Event) => boolean;
  timeoutMs?: number;
  target?: EventTarget;
};

/** First matching ws-map-ready (optional timeout fallback). */
export function onWsMapReadyOnce(options: WsMapReadyOnceOptions): () => void {
  const target = options.target ?? document;
  if (typeof document === 'undefined') return () => {};

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const stop = onWsMapReadyDocument((event) => {
    if (stopped) return;
    if (options.filter && !options.filter(event)) return;
    cleanup();
    options.onReady(event);
  }, target);

  function cleanup(): void {
    if (stopped) return;
    stopped = true;
    stop();
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  }

  if (options.timeoutMs && options.timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      if (stopped) return;
      cleanup();
      options.onReady(new Event('ws-map-ready-timeout'));
    }, options.timeoutMs);
  }

  return cleanup;
}
