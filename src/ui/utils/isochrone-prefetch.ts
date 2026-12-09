import type { FeatureCollection } from 'geojson';
import { getServiceForCapability } from '@local-hosting/waystone/service/registry';
import type { IsochroneOptions, Service } from '@local-hosting/waystone/service/types';
import type { IsochroneTravelMode } from '@local-hosting/waystone/core/isochrone';

export type IsochronePrefetchRequest = {
  lat: number;
  lng: number;
  time: number;
  mode: NonNullable<IsochroneOptions['mode']>;
};

export type IsochronePrefetchController = {
  schedule: (lat: number, lng: number) => void;
  cancel: () => void;
  dispose: () => void;
};

type CacheEntry = {
  data: FeatureCollection;
  expiresAt: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 256;
let resultCache = new WeakMap<Service, Map<string, CacheEntry>>();
let pendingRequests = new WeakMap<Service, Map<string, Promise<FeatureCollection>>>();

function requestKey(request: IsochronePrefetchRequest): string {
  return `${request.lat.toFixed(4)},${request.lng.toFixed(4)}:${request.time}:${request.mode}`;
}

function isFeatureCollection(value: unknown): value is FeatureCollection {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as FeatureCollection).type === 'FeatureCollection' &&
    Array.isArray((value as FeatureCollection).features)
  );
}

function validateRequest(request: IsochronePrefetchRequest): void {
  if (
    !Number.isFinite(request.lat) ||
    request.lat < -90 ||
    request.lat > 90 ||
    !Number.isFinite(request.lng) ||
    request.lng < -180 ||
    request.lng > 180
  ) {
    throw new Error('Isochrone coordinates must be within WGS84 bounds');
  }
  if (!Number.isFinite(request.time) || request.time <= 0) {
    throw new Error('Isochrone travel time must be a positive finite number');
  }
  if (
    request.mode !== 'driving' &&
    request.mode !== 'walking' &&
    request.mode !== 'cycling' &&
    request.mode !== 'driving-traffic'
  ) {
    throw new Error('Isochrone travel mode is not supported');
  }
}

function cacheFor(
  storage: WeakMap<Service, Map<string, CacheEntry>>,
  service: Service
): Map<string, CacheEntry> {
  let cache = storage.get(service);
  if (!cache) {
    cache = new Map();
    storage.set(service, cache);
  }
  return cache;
}

export async function fetchIsochroneGeometry(
  request: IsochronePrefetchRequest
): Promise<FeatureCollection> {
  validateRequest(request);
  const service = getServiceForCapability('isochrone');
  if (!service?.fetchIsochrone) {
    throw new Error('No isochrone provider is configured');
  }

  const key = requestKey(request);
  const cache = cacheFor(resultCache, service);
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    cache.delete(key);
    cache.set(key, cached);
    return cached.data;
  }
  if (cached) cache.delete(key);

  let pending = pendingRequests.get(service);
  if (!pending) {
    pending = new Map();
    pendingRequests.set(service, pending);
  }
  const existingRequest = pending.get(key);
  if (existingRequest) return existingRequest;

  const options: IsochroneOptions = {
    lat: request.lat,
    lng: request.lng,
    minutes: [request.time],
    mode: request.mode,
  };
  const fetchRequest = service.fetchIsochrone(options).then((result) => {
    if (!isFeatureCollection(result)) {
      throw new Error('Isochrone provider returned invalid GeoJSON');
    }
    cache.set(key, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
    while (cache.size > CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache.delete(oldest);
    }
    return result;
  });
  pending.set(key, fetchRequest);

  try {
    return await fetchRequest;
  } finally {
    if (pending.get(key) === fetchRequest) pending.delete(key);
  }
}

export function createIsochronePrefetchController(options: {
  isEnabled: () => boolean;
  debounceMs: number;
  getTravel: () => { time: number; mode: IsochroneTravelMode };
  beforeFetch?: (request: IsochronePrefetchRequest) => Promise<void>;
  onError: (error: unknown, request: IsochronePrefetchRequest) => void;
}): IsochronePrefetchController {
  let timer: ReturnType<typeof setTimeout> | null = null;

  function cancel(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function schedule(lat: number, lng: number): void {
    if (!options.isEnabled()) {
      cancel();
      return;
    }
    const travel = options.getTravel();
    const request: IsochronePrefetchRequest = {
      lat,
      lng,
      time: travel.time,
      mode: travel.mode,
    };
    cancel();
    timer = setTimeout(
      () => {
        timer = null;
        if (!options.isEnabled()) return;
        void (async () => {
          await options.beforeFetch?.(request);
          return fetchIsochroneGeometry(request);
        })().catch((error: unknown) => options.onError(error, request));
      },
      Math.max(0, options.debounceMs)
    );
  }

  return { schedule, cancel, dispose: cancel };
}

export function clearIsochroneGeometryCache(): void {
  resultCache = new WeakMap();
  pendingRequests = new WeakMap();
}
