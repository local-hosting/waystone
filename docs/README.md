# Waystone docs

**Utils vs UI:** [folder-structure.md](folder-structure.md) (TypeScript ↔ Swift).

| Doc | Contents |
|-----|----------|
| [architecture.md](architecture.md) | Three-layer model, package graph, import tiers |
| [providers.md](providers.md) | Map UI backends (MapTiler / Mapbox) |
| [events.md](events.md) | `gk-*` custom events |
| [parity.md](parity.md) | TypeScript ↔ Swift layout and fixture parity |
| [offline.md](offline.md) | Offline map contract (`@local-hosting/waystone/core/contract`, `@local-hosting/waystone/ui/storage`) |
| [mcp.md](mcp.md) | MCP plugin registry and geo tool boundary |
| [socket-ci.md](socket-ci.md) | Socket GitHub App, branch protection, `socket.yml` (no duplicate CLI workflow) |

## Package READMEs

| Package | README |
|---------|--------|
| `@local-hosting/waystone/core` | [core-package.md](core-package.md) — geo utilities |
| `@local-hosting/waystone/ui` | Map Web Components (see architecture + events) |
| `@local-hosting/waystone/env` | `src/env/` — service keys and map credentials |
| `@local-hosting/waystone/h3` | `src/h3/` — H3 geometry (`h3-js` peer) |
| `@local-hosting/waystone/service` | `src/service/` — registry and routing |
| `@local-hosting/waystone/mcp` | `src/mcp/` — transport-neutral MCP tools and plugin registry |
| `@local-hosting/waystone/crosswalk` | `src/crosswalk/` — ZIP / DMA / H3 identity (`@local-hosting/waystone/crosswalk/us`, etc.) |

Start with [architecture.md](architecture.md) for the three-layer model (services, plugins, UI providers).
