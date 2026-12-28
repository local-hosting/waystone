import type { BaseUIProvider } from '../../../providers/types';
import type { EnsureMapProvider, MapProviderHost } from '../../../providers/map-provider-host';

let ensureImpl: EnsureMapProvider | undefined;

export function setEnsureMapProvider(next: EnsureMapProvider): void {
  ensureImpl = next;
}

export async function ensureMapProvider(host: MapProviderHost): Promise<BaseUIProvider> {
  if (!ensureImpl) {
    throw new Error('Map provider loader is not registered.');
  }
  return ensureImpl(host);
}
