/**
 * Plugin registration — wraps API providers from @local-hosting/waystone/* service packages packages.
 * A plugin is metadata + factory; registerWaystonePlugin() installs the Service.
 */

import type { ServiceCapability, ServiceConfig } from './services/types';
import type { Service } from './services/service';
import {
  getService,
  initService,
  registerService,
  removeService,
} from './services/registry';
import { _notifyPluginChainRebuild } from './services/capability-router-rebuild';
import type { CapabilityRouterEnvOverrides } from './types/api-composite';

export type WaystonePluginChainPosition = 'prepend' | 'append';

export interface WaystoneServicePlugin {
  name: string;
  capabilities: ServiceCapability[];
  createService: () => Service;
  /** Where to insert this provider in composite fallback chains (default append). */
  chain?: Partial<Record<ServiceCapability, WaystonePluginChainPosition>>;
}

export interface WaystonePluginRegistration {
  plugin: WaystoneServicePlugin;
  provider: Service;
  initialized: boolean;
}

const pluginRegistrations: WaystonePluginRegistration[] = [];
function notifyPluginChange(): void {
  _notifyPluginChainRebuild();
}

/**
 * Register an optional API provider plugin and insert it into capability chains.
 * Pass config to initialize immediately (e.g. api keys).
 */
export async function registerWaystonePlugin(
  plugin: WaystoneServicePlugin,
  config?: ServiceConfig
): Promise<Service> {
  if (getService(plugin.name)) {
    throw new Error(`Waystone plugin "${plugin.name}" is already registered`);
  }

  const provider = plugin.createService();
  registerService(plugin.name, provider);

  const registration: WaystonePluginRegistration = {
    plugin,
    provider,
    initialized: false,
  };
  pluginRegistrations.push(registration);

  if (config) {
    await initService(plugin.name, config);
    registration.initialized = true;
  }

  notifyPluginChange();
  return provider;
}

/** Initialize a registered plugin (idempotent). */
export async function initWaystonePlugin(
  name: string,
  config: ServiceConfig = {}
): Promise<Service> {
  const registration = pluginRegistrations.find((entry) => entry.plugin.name === name);
  if (!registration) {
    throw new Error(`Waystone plugin "${name}" is not registered`);
  }

  if (!registration.initialized) {
    await initService(name, config);
    registration.initialized = true;
    notifyPluginChange();
  }

  const provider = getService(name);
  if (!provider) {
    throw new Error(`Waystone plugin "${name}" failed to initialize`);
  }
  return provider;
}

/** Remove a plugin from the registry and rebuild capability chains. */
export function unregisterWaystonePlugin(name: string): void {
  const index = pluginRegistrations.findIndex((entry) => entry.plugin.name === name);
  if (index === -1) {
    return;
  }

  pluginRegistrations.splice(index, 1);
  removeService(name);
  notifyPluginChange();
}

export function getWaystonePluginRegistrations(): readonly WaystonePluginRegistration[] {
  return pluginRegistrations;
}

export function applyPluginsToCapabilityChains(
  chains: Partial<Record<ServiceCapability, Service[]>>
): void {
  for (const { plugin, provider } of pluginRegistrations) {
    const capabilities = new Set(plugin.capabilities);
    for (const capability of provider.getCapabilities()) {
      if (!capabilities.has(capability)) {
        continue;
      }

      const position = plugin.chain?.[capability] ?? 'append';
      const chain = chains[capability] ?? [];
      if (position === 'prepend') {
        chain.unshift(provider);
      } else {
        chain.push(provider);
      }
      chains[capability] = chain;
    }
  }
}

/** @internal test helper */
export function _resetWaystonePlugins(): void {
  pluginRegistrations.length = 0;
}

export function createKeyedPluginRegistrar<O extends CapabilityRouterEnvOverrides = CapabilityRouterEnvOverrides>(
  plugin: WaystoneServicePlugin,
  resolveConfig: (overrides?: O) => ServiceConfig | null | undefined
): (overrides?: O) => Promise<void> {
  return async (overrides) => {
    const config = resolveConfig(overrides);
    if (!config) {
      return;
    }

    if (getService(plugin.name)) {
      await initService(plugin.name, config);
      return;
    }

    await registerWaystonePlugin(plugin, config);
  };
}

export function createOptionalPluginRegistrar(
  plugin: WaystoneServicePlugin,
  config?: ServiceConfig
): () => Promise<void> {
  return async () => {
    if (getService(plugin.name)) {
      if (config) {
        await initService(plugin.name, config);
      }
      return;
    }

    await registerWaystonePlugin(plugin, config);
  };
}
