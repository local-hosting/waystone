const PACKAGE_WORKER_PATH = '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs';

export type MapLibreWorkerHost = {
  setWorkerUrl?: (url: string) => void;
  getWorkerUrl?: () => string;
};

function isMapLibreModuleUrl(moduleUrl: string): boolean {
  return /\/maplibre-gl(?:-dev)?\.mjs(?:[?#].*)?$/.test(moduleUrl);
}

/**
 * MapLibre looks for `maplibre-gl-worker.mjs` beside its own module URL.
 * When this file is inlined into another bundle, that sibling does not exist.
 * Only probe a sibling for a real MapLibre module. Otherwise use the package
 * file served next to `maplibre-gl-shared.mjs`.
 */
export async function selectMapLibreWorkerUrl(input: {
  moduleUrl: string;
  pageUrl: string;
  probe: (url: string) => Promise<boolean>;
}): Promise<string | null> {
  if (/^https?:/.test(input.moduleUrl) && isMapLibreModuleUrl(input.moduleUrl)) {
    const sibling = new URL('./maplibre-gl-worker.mjs', input.moduleUrl).href;
    if (await input.probe(sibling)) return null;
  }
  if (!/^https?:/.test(input.pageUrl)) return null;
  const packaged = new URL(PACKAGE_WORKER_PATH, input.pageUrl).href;
  return (await input.probe(packaged)) ? packaged : null;
}

async function probeWorkerUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

export async function pointMapLibreWorker(mod: MapLibreWorkerHost): Promise<void> {
  if (typeof mod.setWorkerUrl !== 'function') return;
  if (mod.getWorkerUrl?.()) return;
  const pageUrl = typeof window === 'undefined' ? '' : window.location.href;
  const url = await selectMapLibreWorkerUrl({
    moduleUrl: import.meta.url,
    pageUrl,
    probe: probeWorkerUrl,
  });
  if (url) mod.setWorkerUrl(url);
}
