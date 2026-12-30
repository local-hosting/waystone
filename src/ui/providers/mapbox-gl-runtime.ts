const WORKER_DIR = 'mapbox-gl';
const WORKER_FILE = 'worker.js';

export type MapboxGlRuntime = {
  Map: new (...args: unknown[]) => unknown;
  NavigationControl?: new (...args: unknown[]) => unknown;
  ScaleControl?: new (...args: unknown[]) => unknown;
  FullscreenControl?: new (...args: unknown[]) => unknown;
  GeolocateControl?: new (...args: unknown[]) => unknown;
  Marker?: new (...args: unknown[]) => unknown;
  Popup?: new (...args: unknown[]) => unknown;
  accessToken?: string;
  setWorkerUrl?: (url: string) => void;
  getWorkerUrl?: () => string;
};

export type MapboxWorkerLocation = {
  moduleUrl: string;
  baseUrl?: string;
  workerUrl?: string;
};

/** Normalize Vite/Rollup/CJS interop shapes from `import('mapbox-gl')`. */
export function resolveMapboxGlRuntime(imported: unknown): MapboxGlRuntime {
  const candidates: unknown[] = [];
  if (imported != null) {
    candidates.push(imported);
    if (typeof imported === 'object') {
      const rec = imported as Record<string, unknown>;
      if (rec.default != null) candidates.push(rec.default);
      const nested = rec.module as { exports?: unknown } | undefined;
      if (nested?.exports != null) candidates.push(nested.exports);
    }
  }
  for (const candidate of candidates) {
    if (candidate != null && typeof candidate === 'object') {
      const MapCtor = (candidate as MapboxGlRuntime).Map;
      if (typeof MapCtor === 'function') {
        return candidate as MapboxGlRuntime;
      }
    }
  }
  throw new Error('Mapbox GL JS Map constructor not found after import');
}

/**
 * Mapbox tile decoding stays inside Waystone.
 * Bundled apps load the worker from the app asset path. Unbundled library
 * builds load the worker copied next to this runtime module.
 */
export function resolveMapboxWorkerUrl(input: MapboxWorkerLocation): string {
  const workerUrl = input.workerUrl?.trim();
  if (workerUrl) return workerUrl;
  const baseUrl = input.baseUrl?.trim();
  if (baseUrl) {
    const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return new URL(`assets/${WORKER_DIR}/${WORKER_FILE}`, new URL(normalized, input.moduleUrl)).href;
  }
  return new URL(`./${WORKER_DIR}/${WORKER_FILE}`, input.moduleUrl).href;
}

function viteBaseUrl(): string | undefined {
  const baseUrl = import.meta.env?.BASE_URL;
  return typeof baseUrl === 'string' && baseUrl.trim() ? baseUrl : undefined;
}

/** Load Mapbox and point its worker at the Waystone-owned asset or a host URL. */
export async function loadMapboxModule(options?: { workerUrl?: string }): Promise<MapboxGlRuntime> {
  let imported: unknown;
  try {
    imported = await import('mapbox-gl/esm');
  } catch {
    imported = await import('mapbox-gl');
  }
  const runtime = resolveMapboxGlRuntime(imported);
  pointMapboxWorker(imported, options);
  pointMapboxWorker(runtime, options);
  return runtime;
}

/** Point an already-loaded Mapbox module at the worker URL before Map construction. */
export function pointMapboxWorker(mod: unknown, options?: { workerUrl?: string }): void {
  if (mod == null || typeof mod !== 'object') return;
  const setWorkerUrl = workerFn(mod, 'setWorkerUrl');
  const getWorkerUrl = workerFn(mod, 'getWorkerUrl');
  if (!setWorkerUrl) return;
  const configured = options?.workerUrl?.trim();
  if (configured) {
    setWorkerUrl(configured);
    return;
  }
  if (getWorkerUrl?.()) return;
  setWorkerUrl(resolveMapboxWorkerUrl({
    moduleUrl: import.meta.url,
    baseUrl: viteBaseUrl(),
  }));
}

/** Reading a missing export throws on a partial module mock, so check the name first. */
function workerFn(mod: object, name: string): ((...args: string[]) => string | void) | undefined {
  if (!Object.keys(mod).includes(name)) return undefined;
  const value = (mod as Record<string, unknown>)[name];
  return typeof value === 'function' ? value as (...args: string[]) => string | void : undefined;
}
