import { ensureGeocodingRouterReady } from '@local-hosting/waystone/service/setup-capability-routers';
import { searchPlacesWithGeocodeFallback } from '@local-hosting/waystone/service/place-search';
import { getCapabilityRouter } from '@local-hosting/waystone/service/registry';
import {
  fetchWayfindingIsochrone,
  fetchWayfindingRoute,
} from '@local-hosting/waystone/service/wayfinding';
import { createWaystoneGeoMcpPlugin, type GeoPlaceResult } from './geo-plugin';
import { createWaystoneTripMcpPlugin } from './plan-trip';
import { McpFeatureRegistry } from './registry';
import { createWaystoneWayfindingMcpPlugin } from './wayfinding-plugin';

function asPair(location: readonly number[]): readonly [number, number] {
  return [location[0] ?? 0, location[1] ?? 0];
}

/** Stdio host: geo, wayfinding, and trip tools backed by Waystone service routers. */
export function createWaystoneMcpRegistry(): McpFeatureRegistry {
  const registry = new McpFeatureRegistry();
  const search = async (args: {
    query?: string;
    near?: readonly [number, number];
    limit?: number;
  }): Promise<readonly GeoPlaceResult[]> => {
    const query = args.query?.trim() ?? '';
    if (!query) return [];
    const results = await searchPlacesWithGeocodeFallback({
      query,
      ll: args.near ? [args.near[0], args.near[1]] : undefined,
      limit: args.limit,
    });
    return results.map((place) => ({
      id: place.id,
      name: place.name,
      location: asPair(place.location),
      ...(place.address ? { address: place.address } : {}),
      ...(place.categories ? { categories: place.categories } : {}),
    }));
  };

  registry.register(createWaystoneGeoMcpPlugin({
    placeSearch: search,
    reverseGeocode: async ({ near, limit }) => {
      await ensureGeocodingRouterReady();
      const router = getCapabilityRouter('geocoding');
      if (!router?.reverseGeocode) return [];
      const result = await router.reverseGeocode({ lat: near[1], lng: near[0], limit });
      return result ? [result] : [];
    },
  }));
  registry.register(createWaystoneWayfindingMcpPlugin({
    directions: fetchWayfindingRoute,
    isochrone: fetchWayfindingIsochrone,
  }));
  registry.register(createWaystoneTripMcpPlugin({
    search: (args) => search({ query: args.query, near: args.near, limit: args.limit }),
    directions: fetchWayfindingRoute,
  }));
  return registry;
}
