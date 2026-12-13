import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWaystoneVitestAliases } from '../scripts/waystone-vitest-aliases.mjs';

const defaultRepoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function pluginVitestAliases(repoRoot: string): Record<string, string> {
  const serviceRoot = path.join(repoRoot, 'src/service');
  const coreRoot = path.join(repoRoot, 'src/core');
  const envRoot = path.join(repoRoot, 'src/env');
  const h3Root = path.join(repoRoot, 'src/h3');
  return {
    '@local-hosting/waystone/service/types': path.join(serviceRoot, 'src/services/types.ts'),
    '@local-hosting/waystone/service/types/api-composite': path.join(serviceRoot, 'src/types/api-composite.ts'),
    '@local-hosting/waystone/service/plugin': path.join(serviceRoot, 'src/plugin.ts'),
    '@local-hosting/waystone/service/registry': path.join(serviceRoot, 'src/services/registry.ts'),
    '@local-hosting/waystone/service/setup-capability-routers': path.join(
      serviceRoot,
      'src/setup-capability-routers.ts'
    ),
    '@local-hosting/waystone/service/builtins': path.join(serviceRoot, 'src/builtins.ts'),
    '@local-hosting/waystone/service': path.join(serviceRoot, 'src/index.ts'),
    '@local-hosting/waystone/env': path.join(envRoot, 'src/index.ts'),
    '@local-hosting/waystone/env/service-keys': path.join(envRoot, 'src/service-keys.ts'),
    '@local-hosting/waystone/env/map-credentials': path.join(envRoot, 'src/map-credentials.ts'),
    '@local-hosting/waystone/env/primitives': path.join(envRoot, 'src/primitives.ts'),
    '@local-hosting/waystone/core/config/env/service-keys': path.join(envRoot, 'src/service-keys.ts'),
    '@local-hosting/waystone/h3': path.join(h3Root, 'src/index.ts'),
    '@local-hosting/waystone/h3/lite': path.join(h3Root, 'src/lite.ts'),
    '@local-hosting/waystone/core/h3': path.join(h3Root, 'src/index.ts'),
    '@local-hosting/waystone/core/utils/retry': path.join(coreRoot, 'utils/retry.ts'),
    '@local-hosting/waystone/core/utils/cache': path.join(coreRoot, 'utils/cache.ts'),
    '../../../core/tests/fixtures/geojson': path.join(coreRoot, 'tests/fixtures/geojson.ts'),
    '../../../core/tests/mocks/fetch': path.join(coreRoot, 'tests/mocks/fetch.ts'),
    '../../../core/tests/mocks/mock-api-provider': path.join(
      coreRoot,
      'tests/mocks/mock-api-provider.ts'
    ),
    '../../../core/tests/fixtures/locations': path.join(coreRoot, 'tests/fixtures/locations.ts'),
  };
}

export function serviceVitestAliases(repoRoot: string): Record<string, string> {
  const serviceRoot = path.join(repoRoot, 'src/service');
  const coreRoot = path.join(repoRoot, 'src/core');
  const envRoot = path.join(repoRoot, 'src/env');
  const h3Root = path.join(repoRoot, 'src/h3');

  return {
    '@local-hosting/waystone/service': path.join(serviceRoot, 'src/index.ts'),
    '@local-hosting/waystone/service/builtins': path.join(serviceRoot, 'src/builtins.ts'),
    '@local-hosting/waystone/service/registry': path.join(serviceRoot, 'src/services/registry.ts'),
    '@local-hosting/waystone/service/types': path.join(serviceRoot, 'src/services/types.ts'),
    '@local-hosting/waystone/service/types/api-composite': path.join(serviceRoot, 'src/types/api-composite.ts'),
    '@local-hosting/waystone/foursquare': path.join(repoRoot, 'src/providers/foursquare/src/index.ts'),
    '@local-hosting/waystone/foursquare/foursquare-places': path.join(
      repoRoot,
      'src/providers/foursquare/src/foursquare-places.ts'
    ),
    '@local-hosting/waystone/google': path.join(repoRoot, 'src/providers/google/src/index.ts'),
    '@local-hosting/waystone/mapbox': path.join(repoRoot, 'src/providers/mapbox/src/index.ts'),
    '@local-hosting/waystone/maptiler': path.join(repoRoot, 'src/providers/maptiler/src/index.ts'),
    '@local-hosting/waystone/core/utils/retry': path.join(coreRoot, 'utils/retry.ts'),
    '@local-hosting/waystone/core/utils/cache': path.join(coreRoot, 'utils/cache.ts'),
    '@local-hosting/waystone/env': path.join(envRoot, 'src/index.ts'),
    '@local-hosting/waystone/env/service-keys': path.join(envRoot, 'src/service-keys.ts'),
    '@local-hosting/waystone/h3': path.join(h3Root, 'src/index.ts'),
    '@local-hosting/waystone/core/h3': path.join(h3Root, 'src/index.ts'),
    '@local-hosting/waystone/core/config/env/service-keys': path.join(envRoot, 'src/service-keys.ts'),
  };
}


export function coreVitestAliases(repoRoot: string): Record<string, string> {
  const coreRoot = path.join(repoRoot, 'src/core');
  const uiRoot = path.join(repoRoot, 'src/ui');
  const envRoot = path.join(repoRoot, 'src/env');
  const h3Root = path.join(repoRoot, 'src/h3');
  const serviceRoot = path.join(repoRoot, 'src/service');
  return {
    '@local-hosting/waystone/core': path.join(coreRoot, 'index.ts'),
    '@local-hosting/waystone/service': path.join(serviceRoot, 'src/index.ts'),
    '@local-hosting/waystone/service/types/api-composite': path.join(serviceRoot, 'src/types/api-composite.ts'),
    '@local-hosting/waystone/env': path.join(envRoot, 'src/index.ts'),
    '@local-hosting/waystone/env/bootstrap': path.join(envRoot, 'src/bootstrap.ts'),
    '@local-hosting/waystone/h3': path.join(h3Root, 'src/index.ts'),
    '@local-hosting/waystone/h3/lite': path.join(h3Root, 'src/lite.ts'),
    '@local-hosting/waystone/ui/config/map-style': path.join(uiRoot, 'config/map-style.ts'),
    '@local-hosting/waystone/ui/layer-styles': path.join(uiRoot, 'utils/layers/styles/index.ts'),
    '@local-hosting/waystone/ui/elements/map-collection': path.join(uiRoot, 'components/elements/map-collection/map-collection.ts'),
    '@local-hosting/waystone/ui/elements/popup': path.join(uiRoot, 'components/elements/popup/popup.ts'),
    '@local-hosting/waystone/ui/elements/isochrone': path.join(uiRoot, 'components/elements/isochrone/isochrone.ts'),
    '@local-hosting/waystone/mapbox': path.join(repoRoot, 'src/providers/mapbox/src/index.ts'),
    '@local-hosting/waystone/maptiler': path.join(repoRoot, 'src/providers/maptiler/src/index.ts'),
    '@local-hosting/waystone/foursquare': path.join(repoRoot, 'src/providers/foursquare/src/index.ts'),
    '@local-hosting/waystone/google': path.join(repoRoot, 'src/providers/google/src/index.ts'),
  };
}


export function loadWaystoneVitestAliases(repoRoot = defaultRepoRoot): Record<string, string> {
  return buildWaystoneVitestAliases(repoRoot);
}

/** Exact-match entries, so a shorter alias such as `…/service` never swallows `…/service/types`. */
export function vitestAliasEntries(aliases: Record<string, string>) {
  return Object.entries(aliases)
    .sort((a, b) => b[0].length - a[0].length)
    .map(([find, replacement]) => ({
      find: new RegExp(`^${find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
      replacement,
    }));
}
