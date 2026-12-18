# Waystone

![version](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/version.svg)
![tests](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/badges/tests.svg)

**One shared way to communicate with maps across web, native, chat, MCP, and offline experiences.**

Waystone gives applications a provider-neutral map contract. Use the same camera, selection, layer, source, theme, and command model everywhere, then connect it to the map provider or local data source that fits your product.

![Waystone demo: map providers, routes, chat, and the San Francisco street descent](docs/assets/waystone-demo.gif)

## Map UI

Display interactive maps in web applications and framework hosts. Waystone supports Web Components and adapters for Vue, React, and Svelte.

```html
<ws-map provider="open-maps" lat="40.7128" lng="-74.006" zoom="12"></ws-map>
```

## Utilities

Use shared geometry and spatial-index tools without tying application logic to a map vendor:

- Coordinates, bounds, distance, containment, and viewport helpers
- H3 and geohash utilities
- Crosswalks for regions, ZIP codes, DMA, and place identity

## Chat and MCP

Connect chat and MCP clients to the same map state used by the visual interface. Commands can move the camera, select places, change layers, switch providers, or undo a change.

Waystone's MCP boundary is transport-neutral and can work with local or remote data sources.

## Offline

Keep map state and data usable when network access is limited:

- Cache map runtime state and snapshots
- Prefetch and serve cached tiles
- Use local PMTiles or raster resources
- Report regional coverage and fallback status

See [Offline maps](docs/offline.md) for storage, coverage, and tile-cache behavior.

## Install

```bash
npm install @local-hosting/waystone
```

## Local development

With Node and Yarn versions from [toolchain.json](toolchain.json) available, start the demo with:

```bash
corepack yarn dev
```

This installs dependencies from the lockfile and starts the Vite demo at http://localhost:3001.

The same demo is published at [local-hosting.github.io/waystone](https://local-hosting.github.io/waystone/).

![A map interface built with Waystone](https://raw.githubusercontent.com/local-hosting/waystone/main/docs/assets/waystone-map-banner.png)

## Quick start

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

await runtime.execute({
  type: 'camera.set',
  camera: { center: [-122.4194, 37.7749], zoom: 11, pitch: 0, bearing: 0 },
});
```

## More

- [Documentation](docs/README.md)
- [Architecture](docs/architecture.md)
- [Map providers](docs/providers.md)
- [Chat and MCP](docs/mcp.md)
- [Offline maps](docs/offline.md)
