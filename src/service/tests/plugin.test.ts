import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MockAPIProvider } from '../../core/tests/mocks/mock-api-provider';
import {
  _resetRegistries,
  getCapabilityRouter,
  getRegisteredServices,
} from '../src/services/registry';
import {
  _resetWaystonePlugins,
  registerWaystonePlugin,
  unregisterWaystonePlugin,
  type WaystoneServicePlugin,
} from '../src/plugin';
import {
  rebuildCapabilityRouters,
  resetCapabilityRouterReady,
} from '../src/services/capability-router-rebuild';

describe('registerWaystonePlugin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRegistries();
    _resetWaystonePlugins();
    resetCapabilityRouterReady();
  });

  it('registers a plugin provider and appends it to placeSearch chain', async () => {
    const plugin: WaystoneServicePlugin = {
      name: 'mock-places',
      capabilities: ['placeSearch'],
      createService: () => {
        const provider = new MockAPIProvider(['placeSearch']);
        provider.getName = () => 'mock-places';
        provider.placeSearchImpl = async () => [
          {
            id: 'mock-1',
            name: 'Mock Place',
            location: [-86.78, 36.16],
          },
        ];
        return provider;
      },
      chain: { placeSearch: 'append' },
    };

    await registerWaystonePlugin(plugin);
    await rebuildCapabilityRouters();

    expect(getRegisteredServices()).toContain('mock-places');
    const router = getCapabilityRouter('placeSearch');
    expect(router).not.toBeNull();

    const results = await router!.placeSearch!({ ll: [-86.78, 36.16] });
    expect(results).toHaveLength(1);
    expect(results[0]?.name).toBe('Mock Place');
  });

  it('removes a plugin and rebuilds the chain', async () => {
    const plugin: WaystoneServicePlugin = {
      name: 'mock-places',
      capabilities: ['placeSearch'],
      createService: () => new MockAPIProvider(['placeSearch']),
      chain: { placeSearch: 'append' },
    };

    await registerWaystonePlugin(plugin);
    await rebuildCapabilityRouters();
    expect(getRegisteredServices()).toContain('mock-places');

    unregisterWaystonePlugin('mock-places');
    expect(getRegisteredServices()).not.toContain('mock-places');
  });
});
