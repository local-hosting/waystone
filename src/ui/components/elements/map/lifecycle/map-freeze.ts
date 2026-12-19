/**
 * Map freeze/unfreeze helpers (Single Responsibility: style ready, resize, WebGL release delay)
 */

import { safeResizeMap } from '../../../../utils/map-surface/map-utils';
import {
  canCreateAnotherMap,
  reconcileLiveMapCountFromDom,
} from './map-webgl-budget';

export {
  WEBGL_CONTEXTS_PER_MAP,
  WEBGL_CONTEXT_BUDGET,
  getWebGLMapBudget,
  getLiveMapCount,
  registerLiveMap,
  unregisterLiveMap,
  reconcileLiveMapCountFromDom,
  canCreateAnotherMap,
  getMaxActiveMaps,
} from './map-webgl-budget';

type MapLike = {
  isStyleLoaded?: () => boolean;
  getStyle?: () => unknown;
  off?: (event: string, fn: () => void) => void;
  on?: (event: string, fn: () => void) => void;
  resize?: () => void;
  triggerRepaint?: () => void;
  loaded?: () => boolean;
  once?: (event: string, fn: () => void) => void;
};

function mapStyleObjectReady(map: MapLike): boolean {
  if (typeof map.getStyle !== 'function') return false;
  try {
    const style = map.getStyle();
    return Boolean(style && typeof style === 'object' && 'version' in style);
  } catch {
    // The style is still being initialized; provider events will settle it.
    return false;
  }
}

/**
 * Wait for map style readiness through actual provider events.
 * Returns true on style/load readiness and false on the bounded timeout.
 */
export function waitForMapStyleReady(
  map: MapLike | null,
  timeout: number = 15000,
): Promise<boolean> {
  if (!map) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    let settled = false;
    let timeoutId: ReturnType<typeof setTimeout>;
    const finish = (ready: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      map.off?.('style.load', handleStyleLoad);
      map.off?.('load', handleLoad);
      resolve(ready);
    };
    const handleStyleLoad = () => finish(true);
    const handleLoad = () => finish(true);

    map.on?.('style.load', handleStyleLoad);
    map.on?.('load', handleLoad);

    timeoutId = setTimeout(() => {
      finish(mapStyleObjectReady(map) || map.loaded?.() === true);
    }, timeout);

    if (mapStyleObjectReady(map)) {
      finish(true);
    }
  });
}

/** Backward-compatible void wrapper for existing UI callers. */
export async function whenStyleReady(map: MapLike | null, timeout: number = 15000): Promise<void> {
  await waitForMapStyleReady(map, timeout);
}

/**
 * Wait for map to be fully ready (idle state).
 */
export function waitForReady(map: MapLike | null, timeout: number = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!map) {
      reject(new Error('No map instance'));
      return;
    }

    if (typeof map.loaded === 'function' && map.loaded()) {
      resolve();
      return;
    }

    const timeoutId = setTimeout(() => {
      reject(new Error('Map ready timeout'));
    }, timeout);

    const handleIdle = () => {
      clearTimeout(timeoutId);
      resolve();
    };

    if (typeof map.once === 'function') {
      map.once('idle', handleIdle);
    } else {
      setTimeout(() => {
        clearTimeout(timeoutId);
        resolve();
      }, 500);
    }
  });
}

/**
 * Resize map to container and trigger repaint.
 * Skips resize when the host/container is hidden or zero-size to avoid MapTiler transformMat4 crashes.
 */
export function resizeAndRepaintMap(map: MapLike | null, hostElement?: HTMLElement | null): void {
  if (!map) return;
  requestAnimationFrame(() => {
    safeResizeMap(map, hostElement);
    if (typeof map.triggerRepaint === 'function') {
      try {
        map.triggerRepaint();
      } catch {
        // Repaint can fail when the map was torn down between scheduling and execution.
      }
    }
  });
}

/**
 * Wait until a new map can be created without exceeding the WebGL budget.
 * Returns false when the budget stays full past timeoutMs.
 */
export async function waitUntilCanCreateMap(timeoutMs: number = 8000): Promise<boolean> {
  if (typeof document !== 'undefined') {
    reconcileLiveMapCountFromDom(document);
  }
  const start = Date.now();
  while (!canCreateAnotherMap()) {
    if (Date.now() - start > timeoutMs) {
      if (typeof document !== 'undefined') {
        reconcileLiveMapCountFromDom(document);
        if (canCreateAnotherMap()) return true;
      }
      return false;
    }
    await delayForWebGLRelease(150);
    if (typeof document !== 'undefined') {
      reconcileLiveMapCountFromDom(document);
    }
  }
  return true;
}

/**
 * Wait for WebGL context to be released (double rAF + delay). Call after map.remove().
 */
export function delayForWebGLRelease(delayMs: number = 150): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, delayMs);
      });
    });
  });
}
