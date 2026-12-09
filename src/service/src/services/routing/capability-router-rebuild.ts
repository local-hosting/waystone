import type { ServiceCapability } from '../types';
import type { Service } from '../service';
import { createCompositeService } from '../routing/composite-service';
import {
  applyPluginsToCapabilityChains,
  getWaystonePluginRegistrations,
} from '../../plugin';
import { getCapabilityRouter, initService, registerCapabilityRouter } from '../registry';

let capabilityRoutersReady: Promise<void> | null = null;

async function initRegisteredPlugins(): Promise<void> {
  for (const registration of getWaystonePluginRegistrations()) {
    if (registration.initialized) {
      continue;
    }
    await initService(registration.plugin.name, {});
    registration.initialized = true;
  }
}

function registerCompositeRouters(chains: Partial<Record<ServiceCapability, Service[]>>): void {
  if (chains.directions?.length) {
    registerCapabilityRouter(
      'directions',
      createCompositeService({
        name: 'composite:directions',
        chains: { directions: chains.directions },
      })
    );
  }

  if (chains.geocoding?.length) {
    registerCapabilityRouter(
      'geocoding',
      createCompositeService({
        name: 'composite:geocoding',
        chains: { geocoding: chains.geocoding },
      })
    );
  }

  if (chains.placeSearch?.length) {
    registerCapabilityRouter(
      'placeSearch',
      createCompositeService({
        name: 'composite:placeSearch',
        chains: { placeSearch: chains.placeSearch },
      })
    );
  }

  if (chains.isochrone?.length) {
    registerCapabilityRouter(
      'isochrone',
      createCompositeService({
        name: 'composite:isochrone',
        chains: { isochrone: chains.isochrone },
      })
    );
  }
}

/** Rebuild composite routers from registered plugins. */
export function markCapabilityRoutersReady(): void {
  capabilityRoutersReady = Promise.resolve();
}

export async function rebuildCapabilityRouters(): Promise<void> {
  await initRegisteredPlugins();
  const chains: Partial<Record<ServiceCapability, Service[]>> = {};
  applyPluginsToCapabilityChains(chains);
  registerCompositeRouters(chains);
  markCapabilityRoutersReady();
}

/** @internal builtins plugin hook */
export function _notifyPluginChainRebuild(): void {
  if (!capabilityRoutersReady) {
    return;
  }
  capabilityRoutersReady = rebuildCapabilityRouters().catch((error) => {
    capabilityRoutersReady = null;
    throw error;
  });
}

/** @internal test helper */
export function resetCapabilityRouterReady(): void {
  capabilityRoutersReady = null;
}

export { getCapabilityRouter };
