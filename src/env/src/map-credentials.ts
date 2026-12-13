import type { MapUiProviderId } from './types/map-provider';
import type { WaystoneEnv } from './types/env';
import {
  MAPBOX_KEY_KEYS,
  MAP_GENERIC_API_KEY_KEYS,
  MAP_PROVIDER_KEYS,
  MAP_REFERER_KEYS,
  MAPTILER_KEY_KEYS,
  PROTOMAPS_KEY_KEYS,
  STADIA_KEY_KEYS,
  TOMTOM_KEY_KEYS,
  AZURE_MAPS_KEY_KEYS,
  HERE_KEY_KEYS,
  ESRI_KEY_KEYS,
} from './types/env';
import { firstEnv, readRuntimeEnv } from './primitives';

export type MapProviderEnv = WaystoneEnv;

const MAP_UI_PROVIDER_IDS: readonly MapUiProviderId[] = [
  'maptiler',
  'mapbox',
  'protomaps',
  'openfreemap',
  'open-maps',
  'carto',
  'stadia',
  'esri',
  'here',
  'tomtom',
  'azure',
  'osm',
  'overture',
];

function normalizeProviderHint(hint: string | undefined): MapUiProviderId | undefined {
  const trimmed = hint?.trim();
  return isMapUiProviderId(trimmed) ? trimmed : undefined;
}

function isMapUiProviderId(value: string | undefined): value is MapUiProviderId {
  return typeof value === 'string' && (MAP_UI_PROVIDER_IDS as readonly string[]).includes(value);
}

export function resolveMaptilerKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, MAPTILER_KEY_KEYS);
}

export function resolveMapboxKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, MAPBOX_KEY_KEYS);
}

export function resolveProtomapsKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, PROTOMAPS_KEY_KEYS);
}

export function resolveStadiaKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, STADIA_KEY_KEYS);
}

export function resolveHereKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, HERE_KEY_KEYS);
}

export function resolveEsriKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, ESRI_KEY_KEYS);
}

export function resolveTomTomKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, TOMTOM_KEY_KEYS);
}

export function resolveAzureMapsKeyFromEnv(env: WaystoneEnv = readRuntimeEnv()): string | undefined {
  return firstEnv(env, AZURE_MAPS_KEY_KEYS);
}

export function resolveMapGenericApiKeyFromEnv(
  env: WaystoneEnv = readRuntimeEnv()
): string | undefined {
  return firstEnv(env, MAP_GENERIC_API_KEY_KEYS);
}

export function resolveMapProviderIdFromEnv(
  env: WaystoneEnv = readRuntimeEnv(),
  options?: { providerHint?: string }
): MapUiProviderId {
  const hint = normalizeProviderHint(options?.providerHint);
  const raw = hint ?? firstEnv(env, MAP_PROVIDER_KEYS);

  if (raw) {
    if (isMapUiProviderId(raw)) return raw;
    throw new Error(`Unknown map provider "${raw}". Set WAYSTONE_MAP_PROVIDER to a supported value.`);
  }

  const maptilerKey = resolveMaptilerKeyFromEnv(env);
  const mapboxKey = resolveMapboxKeyFromEnv(env);
  const protomapsKey = resolveProtomapsKeyFromEnv(env);
  const genericKey = resolveMapGenericApiKeyFromEnv(env);

  if (protomapsKey && !maptilerKey && !mapboxKey) return 'protomaps';
  if (genericKey && !maptilerKey && !mapboxKey) {
    return 'maptiler';
  }
  if (maptilerKey && !mapboxKey) return 'maptiler';
  if (mapboxKey && !maptilerKey) return 'mapbox';
  if (maptilerKey && mapboxKey) return 'maptiler';

  return 'maptiler';
}

export function resolveMapApiKeyFromEnv(
  env: WaystoneEnv = readRuntimeEnv(),
  providerId: MapUiProviderId
): string {
  const generic = resolveMapGenericApiKeyFromEnv(env);

  switch (providerId) {
    case 'maptiler':
      return resolveMaptilerKeyFromEnv(env) ?? generic ?? '';
    case 'mapbox':
      return resolveMapboxKeyFromEnv(env) ?? generic ?? '';
    case 'protomaps':
      return resolveProtomapsKeyFromEnv(env) ?? generic ?? '';
    case 'stadia':
      return resolveStadiaKeyFromEnv(env) ?? generic ?? '';
    case 'here':
      return resolveHereKeyFromEnv(env) ?? generic ?? '';
    case 'esri':
      return resolveEsriKeyFromEnv(env) ?? generic ?? '';
    case 'tomtom':
      return resolveTomTomKeyFromEnv(env) ?? generic ?? '';
    case 'azure':
      return resolveAzureMapsKeyFromEnv(env) ?? generic ?? '';
    case 'openfreemap':
    case 'open-maps':
    case 'carto':
    case 'osm':
    case 'overture':
      return generic ?? '';
    default: {
      const exhaustive: never = providerId;
      return exhaustive;
    }
  }
}

export function resolveMapRefererFromEnv(
  env: WaystoneEnv = readRuntimeEnv(),
  mapHostBaseUrl?: string
): string | undefined {
  const explicit = firstEnv(env, MAP_REFERER_KEYS);
  if (explicit) return explicit;

  if (!mapHostBaseUrl) return undefined;

  try {
    return `${new URL(mapHostBaseUrl).origin}/`;
  } catch {
    return undefined;
  }
}

export function resolveDedicatedMapKeysFromEnv(env: WaystoneEnv = readRuntimeEnv()): {
  maptilerKey?: string;
  mapboxKey?: string;
  protomapsKey?: string;
} {
  return {
    maptilerKey: resolveMaptilerKeyFromEnv(env),
    mapboxKey: resolveMapboxKeyFromEnv(env),
    protomapsKey: resolveProtomapsKeyFromEnv(env),
  };
}
