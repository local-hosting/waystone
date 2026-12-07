import type { MapCollectionElement } from '../components/elements/map-collection/map-collection';
import type { MapElement } from '../components/elements/map/map';
import { reconcileLiveMapCountFromDom } from '../components/elements/map/lifecycle/map-webgl-budget';

const WS_MAP_VITE_RESTORE_DEBOUNCE_MS = 150;

const afterRestoreListeners = new Set<() => void>();

/** Subscribe to dev HMR restore (after connected maps are unfrozen / collections refreshed). */
export function onWsMapsRestoredAfterViteHmr(listener: () => void): () => void {
  afterRestoreListeners.add(listener);
  return () => {
    afterRestoreListeners.delete(listener);
  };
}

function notifyWsMapsRestoredAfterViteHmr(): void {
  for (const listener of afterRestoreListeners) {
    listener();
  }
}

function isPoolManagedMap(el: Element): boolean {
  return Boolean(el.closest('ws-map-collection'));
}

let viteHmrFreezeInFlight: Promise<void> | null = null;

/** Tear down live maps before a ws-map module HMR swap (releases WebGL). */
export function freezeWsMapsForViteHmr(root: ParentNode = document): void {
  const tasks: Promise<void>[] = [];
  for (const el of root.querySelectorAll('ws-map-collection')) {
    const collection = el as MapCollectionElement;
    const frozen = collection.freezeAll?.();
    if (frozen) tasks.push(Promise.resolve(frozen));
  }
  for (const el of root.querySelectorAll('ws-map')) {
    const map = el as MapElement;
    const frozen = map.freeze?.();
    if (frozen) tasks.push(Promise.resolve(frozen));
  }
  viteHmrFreezeInFlight = Promise.all(tasks).then(() => {
    reconcileLiveMapCountFromDom(root);
  });
}

/** Re-init maps that stayed in the document after module HMR (dispose freezes without reconnect). */
export async function restoreConnectedWsMapsAfterViteHmr(
  root: ParentNode = document,
): Promise<void> {
  if (viteHmrFreezeInFlight) {
    await viteHmrFreezeInFlight;
    viteHmrFreezeInFlight = null;
  }

  // Drop leaked budget counts before unfreeze so createMap is not blocked forever.
  reconcileLiveMapCountFromDom(root);

  for (const el of root.querySelectorAll('ws-map-collection')) {
    const collection = el as MapCollectionElement;
    collection.syncActiveCount?.();
    collection.refresh?.();
  }

  for (const el of root.querySelectorAll('ws-map')) {
    const map = el as MapElement;
    if (!map.isConnected) continue;
    if (isPoolManagedMap(el)) continue;
    void map.unfreeze?.();
  }
}

type ViteHotLike = {
  dispose: (cb: () => void) => void;
  accept: (cb: () => void) => void;
  on: (event: string, cb: () => void) => void;
};

let moduleHmrRegistered = false;
let afterUpdateScheduled = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleDebouncedRestore(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void (async () => {
      await restoreConnectedWsMapsAfterViteHmr();
      notifyWsMapsRestoredAfterViteHmr();
    })();
  }, WS_MAP_VITE_RESTORE_DEBOUNCE_MS);
}

/**
 * Debounced restore for Vue / app HMR that does not run waystone module `accept`.
 * Safe to call once per app entry (idempotent).
 */
export function scheduleWsMapRestoreOnViteAfterUpdate(hot: Pick<ViteHotLike, 'on'>): void {
  if (afterUpdateScheduled) return;
  afterUpdateScheduled = true;

  hot.on('vite:afterUpdate', () => {
    scheduleDebouncedRestore();
  });
}

/** Register dispose/accept handlers once per dev session. */
export function registerWsMapViteHmrHandlers(): void {
  if (moduleHmrRegistered) return;
  if (typeof import.meta === 'undefined' || !import.meta.hot) return;

  moduleHmrRegistered = true;
  const hot = import.meta.hot as ViteHotLike;

  hot.dispose(() => {
    freezeWsMapsForViteHmr();
  });
  hot.accept(() => {
    void restoreConnectedWsMapsAfterViteHmr();
  });
  scheduleWsMapRestoreOnViteAfterUpdate(hot);
}