import type { CapabilityRouterEnvOverrides } from './types/api-composite';
import { getCapabilityRouter } from './services/registry';
import { rebuildCapabilityRouters, resetCapabilityRouterReady } from './services/capability-router-rebuild';
import {
  loadFoursquarePlugin,
  loadGooglePlacesPlugin,
  loadMapboxPlugin,
  loadMapTilerPlugin,
} from './plugin-loaders';

let capabilityRoutersReady: Promise<void> | null = null;
let lastOverrides: CapabilityRouterEnvOverrides | undefined;

type PluginRegistrar = (overrides?: CapabilityRouterEnvOverrides) => Promise<void> | void;
type PluginModule = Record<string, unknown>;

async function registerLoadedPlugin(
  load: () => Promise<PluginModule>,
  exportName: string,
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  try {
    const mod = await load();
    const register = mod[exportName];
    if (typeof register === 'function') {
      await (register as PluginRegistrar)(overrides);
    }
  } catch {
    // Optional plugin — consumer installs only the providers they need.
  }
}

/** Register map + routing plugins (MapTiler, Mapbox). */
export async function registerDefaultPlugins(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  await registerLoadedPlugin(loadMapTilerPlugin, 'registerMapTilerPlugin', overrides);
  await registerLoadedPlugin(loadMapboxPlugin, 'registerMapboxPlugin', overrides);
}

/** Register place-search plugins (Foursquare, Google). Loaded on demand. */
export async function registerPlaceSearchPlugins(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  await registerLoadedPlugin(loadFoursquarePlugin, 'registerFoursquarePlugin', overrides);
  await registerLoadedPlugin(loadGooglePlacesPlugin, 'registerGooglePlacesPlugin', overrides);
}

async function bootstrapCapabilityRouters(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  await registerDefaultPlugins(overrides);
  await rebuildCapabilityRouters();
}

function scheduleBootstrap(overrides?: CapabilityRouterEnvOverrides): Promise<void> {
  lastOverrides = overrides;
  capabilityRoutersReady = bootstrapCapabilityRouters(overrides).catch((error) => {
    capabilityRoutersReady = null;
    throw error;
  });
  return capabilityRoutersReady;
}

/** Bootstrap default plugins and composite routers from env keys. */
export function ensureCapabilityRoutersReady(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  if (overrides) {
    return scheduleBootstrap(overrides);
  }
  if (!capabilityRoutersReady) {
    return scheduleBootstrap();
  }
  return capabilityRoutersReady;
}

async function requireCapabilityRouter(
  capability: 'directions' | 'geocoding' | 'placeSearch' | 'isochrone',
  overrides: CapabilityRouterEnvOverrides | undefined,
  message: string,
): Promise<void> {
  await ensureCapabilityRoutersReady(overrides);
  if (!getCapabilityRouter(capability)) {
    throw new Error(message);
  }
}

export function ensureDirectionsRouterReady(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  return requireCapabilityRouter(
    'directions',
    overrides,
    'Directions are not configured. Set WAYSTONE_ROUTING_TOKEN or MAPBOX_TOKEN, or register a directions plugin.',
  );
}

export function ensureGeocodingRouterReady(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  return requireCapabilityRouter(
    'geocoding',
    overrides,
    'Geocoding is not configured. Set WAYSTONE_MAP_API_KEY or a routing token.',
  );
}

export async function ensurePlaceSearchRouterReady(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  await registerPlaceSearchPlugins(overrides);
  await rebuildCapabilityRouters();
  return requireCapabilityRouter(
    'placeSearch',
    overrides,
    'Place search is not configured. Set FOURSQUARE_SERVICE_API_KEY, GOOGLE_PLACES_API_KEY, or register a placeSearch plugin.',
  );
}

export function ensureIsochroneRouterReady(
  overrides?: CapabilityRouterEnvOverrides,
): Promise<void> {
  return requireCapabilityRouter(
    'isochrone',
    overrides,
    'Isochrone routing is not configured. Set WAYSTONE_ROUTING_TOKEN or MAPBOX_TOKEN.',
  );
}

/** @internal test helper */
export function resetGeocodingRouterReady(): void {
  resetCapabilityRouterReady();
}
