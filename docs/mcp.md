# Waystone MCP

Waystone MCP is a forkable, provider-neutral geospatial MCP boundary. It is
separate from map rendering and asset delivery.

## Package surfaces

```ts
import {
  McpFeatureRegistry,
  WaystoneMcpServer,
  createWaystoneGeoMcpPlugin,
} from '@local-hosting/waystone/mcp';
```

Subpaths:

- `@local-hosting/waystone/mcp/registry`
- `@local-hosting/waystone/mcp/server`

## Plugin model

Forks add tools and resources through feature plugins:

```ts
import {
  McpFeatureRegistry,
  createWaystoneGeoMcpPlugin,
  WaystoneMcpServer,
} from '@local-hosting/waystone/mcp';

const registry = new McpFeatureRegistry();
registry.register(createWaystoneGeoMcpPlugin({
  placeSearch: async ({ query, near, limit }) => {
    return localSpatialStore.search({ query, near, limit });
  },
  reverseGeocode: async ({ near, limit }) => {
    return localSpatialStore.reverseGeocode({ near, limit });
  },
  coverage: async ({ near }) => {
    return localSpatialStore.coverage({ near });
  },
}));

const server = new WaystoneMcpServer(registry);
```

`McpFeatureRegistry` is transport-neutral. Private hosts such as `svc-mcp`
can compose Waystone plugins with OAuth, identity, locker, ledger, and
domain-specific plugins.

## Base tools

| Tool | Purpose |
|---|---|
| `map.search` | Search a local provider or spatial store |
| `map.reverseGeocode` | Resolve a coordinate locally |
| `map.coverage` | Report available offline regional coverage |
| `map.read` | Read the provider-neutral map document |
| `map.setCamera` | Set a map camera |
| `map.fitBounds` | Fit a map to bounds |
| `map.select` | Set map selection |
| `map.clearSelection` | Clear map selection |
| `map.setLayerVisibility` | Show or hide a layer |
| `map.upsertLayer` | Create or replace a layer |
| `map.removeLayer` | Remove a layer |
| `map.upsertSource` | Create or replace a map source |
| `map.removeSource` | Remove a map source |
| `map.setTheme` | Set a map theme |
| `map.setProvider` | Switch a provider |
| `map.undo` | Undo the latest map command |
| `map.directions` | Route between WGS84 waypoints |
| `map.isochrone` | Travel-time geometry from an origin |
| `map.planTrip` | Search stops around an anchor and route them |

Tool responses use a provider-neutral envelope:

```json
{
  "results": [],
  "source": "spatialite",
  "trust": "unsigned",
  "revision": "184",
  "coverage": {
    "regions": ["8928308283fffff"],
    "completeness": 0.84,
    "freshness": "2026-12-06T16:08:00Z"
  },
  "fallback": "none"
}
```

The envelope distinguishes “no local match” from “coverage not present.”

## Transport

The included server core handles JSON-RPC MCP methods and can serve newline-
delimited JSON-RPC over stdio. The stdio bin wires place search, reverse
geocoding, directions, isochrones, and `map.planTrip` to the Waystone service
routers. HTTP/SSE or OAuth hosts wrap the same `WaystoneMcpServer` and registry.

The protocol server does not publish or store map assets. Spatial artifacts and
MCP remain separate concerns:

```text
waystone/mcp  -> tool/resource registry and local query projections
```

The MCP host may download and verify spatial artifacts, import them into a
replaceable SQLite/SpatiaLite projection, and then answer local queries.

## Migrating private hosts

The vendor-neutral map and geo logic now belongs in this package:

- Camera movement and fit-bounds
- Selection and layer/source mutations
- Theme/provider switching
- Undo
- Local place search and reverse geocoding
- Map and coverage response envelopes

Private hosts should retain only these concerns:

- OAuth and tenant identity
- Host-specific authorization and ledger operations
- Optional synchronization integrations
- Host-specific tool names and content
- Persistent map sharing and handoff

Register the public geo/map plugins beside host-specific composition plugins.
Do not duplicate `map.zoom`, `map_show`, or private camera logic in public
Waystone packages.
