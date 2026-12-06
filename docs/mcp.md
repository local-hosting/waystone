# Waystone MCP

Waystone MCP is a forkable, provider-neutral geospatial MCP boundary. It is
separate from map rendering and CDN delivery.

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
can compose Waystone plugins with OAuth, Trustbase, locker, ledger, and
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
delimited JSON-RPC over stdio. HTTP/SSE or OAuth hosts wrap the same
`WaystoneMcpServer` and registry.

The protocol server does not publish or store CDN assets. CDN and MCP remain
separate:

```text
waystone/cdn  -> immutable manifests, PMTiles, regional snapshots
waystone/mcp  -> tool/resource registry and local query projections
```

The MCP host may download and verify CDN artifacts, import them into a
replaceable SQLite/SpatiaLite projection, and then answer local queries.

## Migrating Fieldwise hosts

The vendor-neutral map and geo logic now belongs in this package:

- Camera movement and fit-bounds
- Selection and layer/source mutations
- Theme/provider switching
- Undo
- Local place search and reverse geocoding
- Map and coverage response envelopes

Private hosts should retain only these concerns:

- OAuth and tenant identity
- Trustbase locker ACL and ledger operations
- Rally or Bluetooth synchronization
- Fieldwise-specific tool names and content
- Persistent map sharing and handoff

For `fieldwisehq/svc-mcp`, register the public geo/map plugins beside existing
`compose`, `feed`, and `org` plugins. Do not duplicate `map.zoom`,
`map_show`, or locker-camera logic in public Waystone.

For `fieldwisehq/agent`, register the public plugins only for generic
map/runtime behavior. Keep persistent map locker, invite, and canvas behavior
private to that host.

There is no repository named `fieldwisehq/fwt-mcp` in the current organization.
The `fieldwisehq/fw` monorepo's legacy `apps/mcp` surface is a composition host
and should migrate through the same plugin boundary.
