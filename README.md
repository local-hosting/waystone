# Waystone

![version](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/version.svg) ![tests](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/tests.svg)

**A provider-neutral map communication layer for web, native, chat, MCP, and offline UI.**

Waystone defines a standardized way for applications and interfaces to communicate with maps. Its runtime contract carries cameras, selections, layers, sources, viewport state, themes, providers, and commands independently of any one map SDK or transport.

That means chat, MCP, DOM components, Vue, React, Svelte, native clients, and automation can issue the same map operations and observe the same events. Providers and UI frameworks remain replaceable: a host can swap MapTiler, Mapbox, Google, Foursquare, HERE, OSM, Esri, or another implementation without changing the application-facing contract.

![A map interface built with Waystone](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/assets/waystone-map-banner.png)

## Communication model

Waystone separates the map state contract from the way a host renders or persists it:

- `MapRuntime` owns a provider-neutral camera, viewport, selection, layer, source, theme, and provider document.
- Event-driven commands express intent such as `camera.set`, `selection.set`, `layer.upsert`, and `theme.set`.
- Runtime listeners can synchronize desktop UI, chat, MCP tools, native clients, persistence, undo, and other interfaces.
- Provider adapters translate the shared contract into MapLibre, MapTiler, Mapbox, or another map implementation.
- Offline hosts can serve local tiles and spatial data, or persist and replay map commands without a vendor account.

The result is one portable control surface across interactive maps and nonvisual interfaces. A UI or agent can ask for the same operation, receive the same runtime state, and work against a local or remote provider.

## Map UI

Waystone Web Components and framework adapters provide the visual side of the same runtime contract:

- `@local-hosting/waystone/ui` — `<ws-map>` and map controls
- `@local-hosting/waystone/ui/vue` — Vue lifecycle adapter
- `@local-hosting/waystone/ui/react` — React lifecycle adapter
- `@local-hosting/waystone/ui/svelte` — Svelte lifecycle adapter
- `@local-hosting/waystone/ui/adapters/shared` — provider-neutral shared adapter helpers

UI providers translate Waystone state into a specific map SDK. UI service providers and map UI providers remain separate concerns.

## Core utilities

Core utilities are the geometry and runtime foundation used by UI, chat, native, offline, and service integrations:

- `@local-hosting/waystone/core` — coordinates, bounds, viewport, camera, runtime, cache, and containment utilities
- `@local-hosting/waystone/h3` — H3 geometry, hierarchy, tessellation, and viewport coverage
- `@local-hosting/waystone/crosswalk` — ZIP, DMA, H3, geohash, and identity crosswalks
- `@local-hosting/waystone/service` — capability registry and service routing
- `@local-hosting/waystone/env` — credential and service-key bootstrap

## Chat and MCP

Chat and MCP clients use the same provider-neutral runtime operations instead of learning a provider-specific API:

- `@local-hosting/waystone/mcp` — MCP feature registry and Waystone geo tools
- `@local-hosting/waystone/mcp/registry` — feature plugin registry
- `@local-hosting/waystone/mcp/server` — JSON-RPC MCP server core

The transport-neutral server boundary supports local spatial stores, chat hosts, automation, stdio, HTTP/SSE wrappers, and provider-neutral map responses.

## Offline and CDN

Offline support is built around explicit coverage, caching, and fallback contracts:

- `@local-hosting/waystone/core/contract` — offline policy, prefetch, and runtime contracts
- `@local-hosting/waystone/ui/storage` — web camera persistence and tile cache adapters
- `@local-hosting/waystone-cdn` — reusable GeoJSON, H3, geohash, and crosswalk assets

Offline hosts can prefetch tiles, serve local PMTiles or cached raster resources, persist map state, and return coverage or snapshot status through the same command and response model.

## Waystone Shape CDN

Waystone now includes a companion project: the **Waystone Shape CDN** (`@local-hosting/waystone-cdn`). It brings together the pipeline and host for reusable GeoJSON shapes and shared spatial data, including US, Japan, Canada and UK crosswalks and H3 index assets. It lives in this repository as a separate workspace from the Waystone SDK.

See the [CDN guide](cdn/README.md) for what it contains and how to run it locally.

## Install

Install the SDK from npm:

```bash
npm install @local-hosting/waystone
```

## Use

Create one provider-neutral runtime and use the same commands from a web UI, MCP tool, native bridge, or offline host:

```ts
import { createMapRuntime } from '@local-hosting/waystone/core';

const runtime = createMapRuntime({
  document: {
    id: 'main',
    camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 0, bearing: 0 },
    layers: {},
    sources: {},
  },
  mode: 'ui',
});

runtime.subscribe(({ document }) => {
  // React, Svelte, MCP, native UI, persistence, or offline sync.
  console.log(document.camera);
});

await runtime.execute({
  type: 'camera.set',
  camera: { center: [-122.4194, 37.7749], zoom: 11, pitch: 0, bearing: 0 },
});
```

## What's included

| Subpath | Purpose |
| --- | --- |
| `env` | Credentials and service-key bootstrap |
| `h3` | H3 geometry |
| `core` | Geographic utilities |
| `ui` | Map web components and framework adapters |
| `service` | Service registry, routing, and plugin hooks |
| `crosswalk` | ZIP, DMA, H3, and identity crosswalks |
| `mcp` | Transport-neutral MCP registry and geo tool adapters |
| `foursquare`, `google`, `mapbox`, `maptiler`, `here`, `osm`, `esri` | Provider plugins |

Framework adapters are available for Vue, React, and Svelte, with shared adapter utilities:

- `@local-hosting/waystone/ui/vue`
- `@local-hosting/waystone/ui/react`
- `@local-hosting/waystone/ui/svelte`
- `@local-hosting/waystone/ui/adapters/shared`

## Documentation

- [Architecture](docs/architecture.md) — package graph, provider layers, and import tiers
- [Providers](docs/providers.md) — MapTiler and Mapbox UI/service integrations
- [Events](docs/EVENTS.md) — `ws-*` custom events
- [Offline](docs/offline.md) — map and storage contracts
- [TypeScript/Swift parity](docs/parity.md) — cross-platform layout and fixtures
- [Documentation index](docs/README.md) — complete package documentation

## CI

| Workflow | Role |
| --- | --- |
| `ci.yml` | build + parity fixtures + `yarn check` |
| `guard-main.yml` | reject direct pushes to main |

Toolchain: [toolchain.json](toolchain.json) — `yarn verify:toolchain` is the first step of `yarn check`.

## Develop

This repository requires **Node ≥ 26**.

```bash
yarn install
yarn build
yarn test
yarn typecheck
yarn demo
```

Use `yarn check` for the complete validation suite.
