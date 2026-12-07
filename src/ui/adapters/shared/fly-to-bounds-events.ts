import type { Bounds } from '@local-hosting/waystone/core/types';

export const WS_FLY_TO_BOUNDS_EVENT = 'ws-fly-to-bounds';

export type WsFlyToBoundsDetail = {
  /** Target map/card id (e.g. market slug). Omit to broadcast. */
  sourceId?: string;
  bounds: Bounds;
  market?: string;
};

export function dispatchWsFlyToBounds(detail: WsFlyToBoundsDetail): void {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(
    new CustomEvent(WS_FLY_TO_BOUNDS_EVENT, {
      detail,
      bubbles: true,
    })
  );
}

/** Listen for fly-to requests scoped to a map container source id. */
export function bindWsFlyToBounds(
  sourceId: string | undefined,
  onFly: (detail: WsFlyToBoundsDetail) => void
): () => void {
  if (typeof document === 'undefined') return () => {};

  const handler = (event: Event): void => {
    const detail = (event as CustomEvent<WsFlyToBoundsDetail>).detail;
    if (!detail?.bounds) return;
    if (sourceId && detail.sourceId && detail.sourceId !== sourceId) return;
    onFly(detail);
  };

  document.addEventListener(WS_FLY_TO_BOUNDS_EVENT, handler as EventListener);
  return () => document.removeEventListener(WS_FLY_TO_BOUNDS_EVENT, handler as EventListener);
}
