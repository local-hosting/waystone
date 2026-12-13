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

type MapLibreModuleShape = {
  Map?: unknown;
  default?: MapLibreModuleShape;
};

/** Load MapLibre and point its worker. Callers never touch the worker API. */
export async function loadMapLibreModule<T extends MapLibreModuleShape>(): Promise<T> {
  const mod = await import('maplibre-gl');
  await pointMapLibreWorker(readWorkerHost(mod));
  return mapLibreSdkFromModule<T>(mod);
}

function readWorkerHost(mod: unknown): MapLibreWorkerHost {
  if (!mod || typeof mod !== 'object') return {};
  try {
    const host = mod as MapLibreWorkerHost;
    return {
      setWorkerUrl: typeof host.setWorkerUrl === 'function' ? host.setWorkerUrl.bind(host) : undefined,
      getWorkerUrl: typeof host.getWorkerUrl === 'function' ? host.getWorkerUrl.bind(host) : undefined,
    };
  } catch {
    return {};
  }
}

function mapLibreSdkFromModule<T extends MapLibreModuleShape>(mod: unknown): T {
  const candidate = mod as T;
  if (typeof candidate.Map === 'function') return candidate;
  const fallback = candidate.default;
  if (fallback && typeof fallback.Map === 'function') return fallback as T;
  throw new Error('maplibre-gl did not export Map');
}
