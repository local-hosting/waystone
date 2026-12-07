# Offline maps

Shared contract in `@local-hosting/waystone/core/contract`. Web storage in `@local-hosting/waystone/ui/storage`. Swift mirror: [`waystone-swift/docs/offline.md`](../../waystone-swift/docs/offline.md).

Waystone stores **map runtime state** (camera, tile cache, snapshots) keyed by `mapId`. Domain data (venues, markers, sync) stays in the host app.

## Key types

| Type | Purpose |
|------|---------|
| `MapLocalState` | Per-`mapId` camera + `selectedPinId` |
| `MapLocalPersistScope` | `memory` \| `session` \| `durable` |
| `MapOfflinePrefetchRequest` | Cache tiles for bounds + zoom range |
| `MapOfflinePolicy` | `onlineOnly` \| `cacheFirst` \| `snapshotFallback` |

## Web imports

```typescript
import { MapOfflineDefaults, validateOfflinePrefetchRequest } from '@local-hosting/waystone/core/contract';
import { MapLocalStore, MapOfflineTileCache, MapOfflineContextLoader } from '@local-hosting/waystone/ui/storage';
```

## Defaults (`MapOfflineDefaults`)

| Setting | Web | Native Mapbox |
|---------|-----|---------------|
| Storage budget | 200 MB | 500 MB |
| Max prefetch zoom | z15 | z17 |
| Max tile count | 8,000 | — |

Coverage policy:

- `liveMapCoverageThreshold`: 0.8 — recommend live map when cache coverage ≥ 80%
- `snapshotFallbackCoverageThreshold`: 0.5 — recommend snapshot fallback when coverage < 50%
- Snapshot limits: 2 MB per map, 20 MB total

Use `validateOfflinePrefetchRequest()` before prefetching; it enforces zoom range and tile-count budgets.

## Using prefetched web tiles

Prefetching stores tiles but does not automatically intercept map requests.
Applications can opt in by routing their provider's tile requests through
`MapOfflineTileCache.fetchTile` in their own service worker:

```js
import { MapOfflineTileCache } from '@local-hosting/waystone/ui/storage/map-offline-tile-cache';

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' &&
      url.origin === 'https://tiles.example.com' &&
      url.pathname.startsWith('/tiles/')) {
    event.respondWith(MapOfflineTileCache.getInstance().fetchTile(event.request));
  }
});
```

Replace the example origin and path with the provider's tile URLs and bundle
the module into the host application's service worker. Matching requests use
prefetched tiles first and otherwise use the network. Pass `true` as the second
argument to reject cache misses without a network request. This only handles
tile URLs that match the prefetch template; styles, fonts, sprites, the app
shell, and other assets need their own offline strategy. Ensure the provider
permits offline storage. Service-worker availability and provider-specific
request formats can limit this integration.

MapTiler's SDK normally loads its map worker from a CDN. For offline use,
configure a locally served worker before creating the map, for example with
the SDK's `@maptiler/sdk/vite-worker` helper in a Vite application. The
worker and any files it imports must also be available offline. Protomaps'
generated PMTiles style uses remote fonts and sprites by default, so provide
an offline-capable style or cache those assets separately.

Run the browser integration test with
`node --test scripts/tests/offline-map.browser.test.mjs` (Playwright's
Chromium headless shell must be installed). It verifies the Protomaps,
Mapbox, and MapTiler UI providers can load prefetched local raster tiles after
an offline reload with a separately cached app shell and map assets. The
test uses local fixtures, not hosted provider styles or tiles, and configures
a local worker for MapTiler. Provider-hosted resources and storage permissions
must be verified separately.

## Not stored by waystone

Venue/marker documents, auth tokens, signed geo URLs, application datasets.
