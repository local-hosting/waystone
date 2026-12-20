const WORKER_FILE = 'maplibre-gl-worker.mjs';

type MapLibreWorkerLocation = {
  moduleUrl: string;
  baseUrl?: string;
};

/**
 * MapLibre tile decoding stays inside Waystone.
 * Bundled apps load the worker from the app asset path. Unbundled library
 * builds load the worker copied next to this runtime module.
 */
export function resolveMapLibreWorkerUrl(input: MapLibreWorkerLocation): string {
  const baseUrl = input.baseUrl?.trim();
  if (baseUrl) {
    const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return new URL(`assets/${WORKER_FILE}`, new URL(normalized, input.moduleUrl)).href;
  }
  return new URL(`./${WORKER_FILE}`, input.moduleUrl).href;
}

function viteBaseUrl(): string | undefined {
  const baseUrl = import.meta.env?.BASE_URL;
  return typeof baseUrl === 'string' && baseUrl.trim() ? baseUrl : undefined;
}

type MapLibreModuleShape = {
  Map?: unknown;
  default?: MapLibreModuleShape;
};

/** Load MapLibre and point its worker at the Waystone-owned asset. */
export async function loadMapLibreModule<T extends MapLibreModuleShape>(): Promise<T> {
  const mod = (await import('maplibre-gl')) as unknown as T;
  pointWorker(mod);
  if (typeof mod.Map === 'function') return mod;
  if (mod.default && typeof mod.default.Map === 'function') return mod.default as T;
  throw new Error('maplibre-gl did not export Map');
}

function pointWorker(mod: object): void {
  const setWorkerUrl = workerFn(mod, 'setWorkerUrl');
  const getWorkerUrl = workerFn(mod, 'getWorkerUrl');
  if (!setWorkerUrl || getWorkerUrl?.()) return;
  setWorkerUrl(resolveMapLibreWorkerUrl({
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
