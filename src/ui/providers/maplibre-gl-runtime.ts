const PACKAGE_WORKER_PATH = '/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs';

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
    // A dev server's SPA fallback answers a missing file with 200 and the HTML page.
    return response.ok && /javascript/i.test(response.headers.get('content-type') ?? '');
  } catch {
    return false;
  }
}

type MapLibreModuleShape = {
  Map?: unknown;
  default?: MapLibreModuleShape;
};

/** Load MapLibre and point its worker when this bundle has no sibling worker file. */
export async function loadMapLibreModule<T extends MapLibreModuleShape>(): Promise<T> {
  const mod = (await import('maplibre-gl')) as unknown as T;
  await pointWorker(mod);
  if (typeof mod.Map === 'function') return mod;
  if (mod.default && typeof mod.default.Map === 'function') return mod.default as T;
  throw new Error('maplibre-gl did not export Map');
}

async function pointWorker(mod: object): Promise<void> {
  const setWorkerUrl = workerFn(mod, 'setWorkerUrl');
  const getWorkerUrl = workerFn(mod, 'getWorkerUrl');
  if (!setWorkerUrl || getWorkerUrl?.()) return;
  const pageUrl = typeof window === 'undefined' ? '' : window.location.href;
  const url = await selectMapLibreWorkerUrl({
    moduleUrl: import.meta.url,
    pageUrl,
    probe: probeWorkerUrl,
  });
  if (url) setWorkerUrl(url);
}

/** Reading a missing export throws on a partial module mock, so check the name first. */
function workerFn(mod: object, name: string): ((...args: string[]) => string | void) | undefined {
  if (!Object.keys(mod).includes(name)) return undefined;
  const value = (mod as Record<string, unknown>)[name];
  return typeof value === 'function' ? value as (...args: string[]) => string | void : undefined;
}
