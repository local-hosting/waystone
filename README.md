# Waystone

![version](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/version.svg) ![tests](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/tests.svg)

**Maps and places for apps that need more than a single vendor SDK.**

Waystone provides a unified mapping kit to handle search, routing, math and visualizations. Built with MCP in mind, we enable event-driven controls for interfaces with chat. It's plugin-based so you can choose your favorite tile providers, or go offline-first.

![A map interface built with Waystone](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/assets/waystone-map-banner.png)

## Waystone Shape CDN

Waystone now includes a companion project: the **Waystone Shape CDN** (`@local-hosting/waystone-cdn`). It brings together the pipeline and host for reusable GeoJSON shapes and shared spatial data, including US, Japan, Canada and UK crosswalks and H3 index assets. It lives in this repository as a separate workspace from the Waystone SDK.

See the [CDN guide](cdn/README.md) for what it contains and how to run it locally.

## Install

Install the SDK from npm:

```bash
npm install @local-hosting/waystone
```

## Use

For example, you can start Waystone's built-in service routers like this:

```ts
import {
  ensureCapabilityRoutersReady,
  ensurePlaceSearchRouterReady,
} from '@local-hosting/waystone/service/builtins';

await ensureCapabilityRoutersReady();
await ensurePlaceSearchRouterReady();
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
