export type WsMapThemeRefreshHost = {
  addEventListener?: (type: string, listener: EventListener) => void;
  removeEventListener?: (type: string, listener: EventListener) => void;
  whenStyleReady?: (timeoutMs?: number) => Promise<void>;
  getMap?: () => {
    getSource?: (id: string) => unknown;
    getLayer?: (id: string) => unknown;
  } | null;
};

export type WsMapThemeRefreshOverlayIds = {
  sourceId: string;
  pointLayerId: string;
};

const STYLE_READY_TIMEOUT_MS = 4000;
const OVERLAY_DROP_POLL_FRAMES = 24;

function overlaysStillPresent(
  el: WsMapThemeRefreshHost,
  ids: WsMapThemeRefreshOverlayIds | undefined,
): boolean {
  if (!ids) return false;
  const map = el.getMap?.();
  if (!map?.getSource || !map.getLayer) return false;
  return Boolean(map.getSource(ids.sourceId) && map.getLayer(ids.pointLayerId));
}

function waitAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 16);
  });
}

/** Bind app-owned overlay refreshes to a ws-map theme/style lifecycle. */
export function bindWsMapThemeRefresh(
  el: HTMLElement | null | undefined,
  refresh: () => void | Promise<void>,
  overlayIds?: WsMapThemeRefreshOverlayIds,
): () => void {
  const host = el as WsMapThemeRefreshHost | null | undefined;
  if (!host?.addEventListener || !host.removeEventListener) {
    return () => undefined;
  }

  let generation = 0;

  const run = async (): Promise<void> => {
    const gen = ++generation;
    try {
      await host.whenStyleReady?.(STYLE_READY_TIMEOUT_MS);
    } catch {
      // Style readiness is a recovery signal; refresh can still run.
    }
    if (gen !== generation) return;

    if (!overlayIds) {
      await refresh();
      return;
    }

    if (!overlaysStillPresent(host, overlayIds)) {
      await refresh();
      return;
    }

    for (let i = 0; i < OVERLAY_DROP_POLL_FRAMES; i++) {
      await waitAnimationFrame();
      if (gen !== generation) return;
      if (!overlaysStillPresent(host, overlayIds)) {
        await refresh();
        return;
      }
    }
  };

  const onEvent = (): void => {
    void run();
  };

  host.addEventListener('ws-map-style-load', onEvent);
  host.addEventListener('ws-theme-change', onEvent);

  return () => {
    generation += 1;
    host.removeEventListener?.('ws-map-style-load', onEvent);
    host.removeEventListener?.('ws-theme-change', onEvent);
  };
}
