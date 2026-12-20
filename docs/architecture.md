# Architecture

**Utils vs UI folders:** [folder-structure.md](folder-structure.md).

Waystone uses **provider** in three layers. Each has its own registry — they are not interchangeable.

| Layer | Location | Role |
|-------|----------|------|
| **Service** | `@local-hosting/waystone/service` + `src/providers/*` | HTTP: place search, geocoding, isochrones, directions |
| **Plugin** | `WaystoneServicePlugin` in each `src/providers/*` package | npm install boundary + `registerWaystonePlugin()` |
| **UI provider** | `@local-hosting/waystone/ui` (`src/providers/`) | Map rendering (MapTiler SDK, Mapbox GL JS) |

```text
@local-hosting/waystone/foursquare          ← service package
  └── WaystoneServicePlugin
        └── FoursquareService
              └── registerService('foursquare', …)

MapboxUIProvider            ← separate UI registry (draws the map)
```

Say **service**, **plugin**, or **UI provider** — not bare "provider".

## Monorepo layout

| Package | Path |
|---------|------|
| `@local-hosting/waystone/env` | `src/env/` |
| `@local-hosting/waystone/h3` | `src/h3/` |
| `@local-hosting/waystone/core` | `src/core/` |
| `@local-hosting/waystone/ui` | `src/ui/` |
| `@local-hosting/waystone/service` | `src/service/` |
| `@local-hosting/waystone/crosswalk` | `src/crosswalk/` |
| `@local-hosting/waystone/foursquare`, `@local-hosting/waystone/google`, `@local-hosting/waystone/mapbox`, `@local-hosting/waystone/maptiler`, `@local-hosting/waystone/here`, `@local-hosting/waystone/osm`, `@local-hosting/waystone/esri`, `@local-hosting/waystone/overture` | `src/providers/*/` |

## Install

Public install from [npmjs.com](https://www.npmjs.com/package/@local-hosting/waystone) (no token):

```bash
npm install @local-hosting/waystone
```

npm ships **one** dependency: `@local-hosting/waystone` (built slices under `src/*/dist/` in the tarball). A slim app is built by **which subpaths you import**, not by installing multiple packages — your bundler only pulls what you reference. The npm publish build does **not** include provider plugin subpaths for Mapbox, Google, or MapTiler (monorepo/checkout only); **`./foursquare`** is published. See [npm-publish.md](./npm-publish.md).

| Need | Import subpath |
|------|----------------|
| Geo utils only | `@local-hosting/waystone/core` |
| Map UI | `@local-hosting/waystone/ui` |
| Place search / geocoding / isochrones | `@local-hosting/waystone/service` |
| Vendor APIs | `@local-hosting/waystone/foursquare`, `/mapbox`, `/maptiler`, … (see layout table above) |

## Bootstrap

**`ensureCapabilityRoutersReady()`** (`@local-hosting/waystone/service/builtins`): registers MapTiler + Mapbox routing plugins when env keys are present (geocoding, isochrone, directions).

**`ensurePlaceSearchRouterReady()`**: loads Foursquare + Google place-search plugins on demand, then rebuilds routers.

**Capability-specific helpers**: `ensureGeocodingRouterReady()`, `ensureIsochroneRouterReady()`.

**Opt-in**: HERE, OSM, Esri, and Overture places — register explicitly. The Overture basemap is the `overture` map provider. Theme overlays still register with `registerOvertureLayerDatasets({ release })` from `@local-hosting/waystone/ui/geojson-loader`.

```typescript
import {
  ensureCapabilityRoutersReady,
  ensurePlaceSearchRouterReady,
} from '@local-hosting/waystone/service/builtins';
import { registerOsmPlugin } from '@local-hosting/waystone-osm';

await ensureCapabilityRoutersReady();
await registerOsmPlugin();
await ensurePlaceSearchRouterReady();
```


## Same vendor, two jobs

| Concern | Import | Example |
|---------|--------|---------|
| Draw map | `@local-hosting/waystone/ui` | `MapboxUIProvider`, `<ws-map provider="mapbox">` |
| HTTP APIs | `@local-hosting/waystone/mapbox` | `MapboxService` (geocode, isochrone, directions) |

`<ws-isochrone>` uses the **service** registry (`getServiceForCapability('isochrone')`), not the UI provider registry.

## Authoring a service plugin

```typescript
import type { WaystoneServicePlugin } from '@local-hosting/waystone/service/plugin';
import { Service } from '@local-hosting/waystone/service/types';
import { registerWaystonePlugin } from '@local-hosting/waystone/service/plugin';

class HerePlacesProvider extends Service {
  getName() { return 'here-places'; }
  getCapabilities() { return ['placeSearch'] as const; }
  async initialize() {}
  async placeSearch() { return []; }
}

export const herePlacesPlugin: WaystoneServicePlugin = {
  name: 'here-places',
  capabilities: ['placeSearch'],
  createProvider: () => new HerePlacesProvider(),
  chain: { placeSearch: 'append' },
};

await registerWaystonePlugin(herePlacesPlugin, { apiKey: process.env.HERE_API_KEY });
```

## Map session (MVVM)

`MapRuntime` is the provider-neutral model. `createMapSession` is the framework-neutral view-model: derived camera/selection/layer state, intents, and host ports for persistence, selection identity, and URL. View binders in `src/ui/map-session` attach a live map. Vue, React, and Svelte adapters subscribe to session state. `createMapReplay` stores that state as a time series, encodes it, and plays it back through the same session. Pass that encoding as `playback`, and set `autoplay` to start it.

- `@local-hosting/waystone/core/map-session`
- `@local-hosting/waystone/core/replay`
- `@local-hosting/waystone/ui/map-session`

## Framework adapters

Thin lifecycle glue over Web Components — optional peer deps per framework:

- `@local-hosting/waystone/ui/vue`
- `@local-hosting/waystone/ui/react`
- `@local-hosting/waystone/ui/svelte`
- `@local-hosting/waystone/ui/adapters/shared`

Import vendor service classes from `src/providers/*` packages, not from `@local-hosting/waystone/service`.

## Import tiers (tree-shaking)

| Tier | Package / subpath | Pulls `h3-js`? |
|------|-------------------|----------------|
| Distance / bounds | `@local-hosting/waystone/core/distance`, `@local-hosting/waystone/core/bounds` | No |
| Spatial H3 decode | `@local-hosting/waystone/core/spatial/decode` | Yes (via `@local-hosting/waystone/h3`) |
| Env keys | `@local-hosting/waystone/env`, `@local-hosting/waystone/env/service-keys` | No |
| H3 lite | `@local-hosting/waystone/h3/lite` | No |
| H3 full | `@local-hosting/waystone/h3` | Yes (peer) |
| H3 (legacy) | `@local-hosting/waystone/core/h3` | Yes — deprecated re-export of `@local-hosting/waystone/h3` |
| UI map | `@local-hosting/waystone/ui`, `@local-hosting/waystone/ui/elements-lite` | Via optional chunks |
| Service builtins | `@local-hosting/waystone/service/builtins` | No (explicit import) |
| Crosswalk | `@local-hosting/waystone/crosswalk`, `@local-hosting/waystone/crosswalk/us` | Via `@local-hosting/waystone/h3` when H3 lookups used |

Run `yarn workspace @local-hosting/waystone/core bundle-smoke` (included in `test:all`) to guard distance-only bundles.
