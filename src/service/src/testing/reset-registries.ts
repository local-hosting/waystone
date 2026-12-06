import { _resetRegistries as resetAPIRegistries } from '../services/registry';
import { _resetWaystonePlugins } from '../plugin';
import { resetCapabilityRouterReady } from '../services/routing/capability-router-rebuild';

/** Reset service registry, plugin registrar, and capability router (tests). */
export function resetWaystoneServiceRegistries(): void {
  resetAPIRegistries();
  _resetWaystonePlugins();
  resetCapabilityRouterReady();
}

export { resetAPIRegistries, _resetWaystonePlugins, resetCapabilityRouterReady };
