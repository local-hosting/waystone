# Repository folder structure (Utils vs UI)

Canonical cross-platform layout. Swift mirror: [`waystone-swift/docs/folder-structure.md`](../../waystone-swift/docs/folder-structure.md).

## Top level (`waystone/src/`)

| Folder | Role | Swift analogue |
|--------|------|----------------|
| **`core/`** | Geo math + map contract source (`utils/*`, `contract/`) | `WaystoneCore` + `WaystoneContract` |
| **`h3/`**, **`env/`**, **`crosswalk/`**, **`formats/`** | Additional utils slices | `WaystoneCore/Utils/h3` (H3); env has no Swift module |
| **`ui/`** | Custom elements, tokens, adapters | `WaystoneUI`, `WaystoneUIMapbox` |
| **`service/`** | HTTP capability routers | — |
| **`providers/`** | Vendor plugins: `util` \| `service` \| `ui` | Mapbox → `WaystoneUIMapbox` |

```text
src/
├── core/           ← UTILS + contract (npm @local-hosting/waystone/core)
│   └── src/
│       ├── utils/    parity domains (bounds, bearing, …)
│       └── contract/ offline + lifecycle ids
├── h3/             ← @local-hosting/waystone/h3
├── env/            ← @local-hosting/waystone/env
├── crosswalk/
├── formats/
├── ui/             ← UI (web map surface)
│   └── src/        elements, facades, bootstrap
├── service/
└── providers/
```

## Utils — TypeScript detail

### `src/core/`

| Path | npm subpath | Swift |
|------|-------------|--------|
| **`utils/<domain>/`** | `@local-hosting/waystone/core/<domain>` | `WaystoneCore/Utils/<domain>/` |
| **`contract/`** | `@local-hosting/waystone/core/contract` | `WaystoneContract/` |

Mapping domains are framework-neutral and exported through stable subpaths:

| Path | npm subpath | Role |
|------|-------------|------|
| `src/core/utils/camera/` | `@local-hosting/waystone/core/camera` | Read, compare, animate, and encode map cameras |
| `src/core/utils/viewport/` | `@local-hosting/waystone/core/viewport` | Normalize viewport bounds and filter viewport features |
| `src/core/utils/map-runtime/` | `@local-hosting/waystone/core/map-runtime` | Provider-neutral map document, commands, events, and headless runtime |
| `src/core/utils/map-session/` | `@local-hosting/waystone/core/map-session` | Framework-neutral map session view-model, intents, and host ports |
| `src/core/utils/selection/` | `@local-hosting/waystone/core/selection` | Generic hover/selection state machine |
| `src/core/utils/isochrone/` | `@local-hosting/waystone/core/isochrone` | Provider-neutral isochrone parameters and validation |
| `src/core/utils/timeline/` | `@local-hosting/waystone/core/timeline` | Generic timeline playback primitives |
| `src/core/utils/replay/` | `@local-hosting/waystone/core/replay` | Record a map session as a time series and play it back |
| `src/core/utils/csv/` | `@local-hosting/waystone/core/csv` | Provider-neutral CSV serialization and browser save |
| `src/ui/runtime.ts` | `@local-hosting/waystone/ui/runtime` | DOM/UI mounting and provider swapping around the shared runtime |
| `src/ui/map-session/` | `@local-hosting/waystone/ui/map-session` | Bind a map session to a live map view |

### Other utils packages

| Folder | Import |
|--------|--------|
| `src/h3/src/` | `@local-hosting/waystone/h3` |
| `src/env/src/` | `@local-hosting/waystone/env` |
| `src/crosswalk/src/` | `@local-hosting/waystone/crosswalk` |
| `src/formats/src/` | `@local-hosting/waystone/formats` |
| `src/mcp/src/` | `@local-hosting/waystone/mcp` |

## UI — TypeScript (`src/ui/`)

| Path | Role | Swift |
|------|------|--------|
| **`src/ui/`** | `ws-*` sources, `elements-lite`, facades | `WaystoneUI/Components/`, `Bootstrap/`, `Utils/` |
| **`config/`** | Build/test config for UI slice | — |
| `src/ui/utils/isochrone-shape.ts` | `@local-hosting/waystone/ui/isochrone-shape`: register, mount/update, and clear parsed `<ws-isochrone>` elements | — |

**Rule:** Geo math and offline **policy numbers** live under **`core/`**. **Rendering and lifecycle** live under **`ui/`** or **`providers/*/ui`**.

## Build outputs

Dist: `src/core/dist/`, `src/ui/dist/`, … Post-build: `yarn build:postprocess-dist`.

## Verification

- `yarn check:folder-layout`
- `yarn check:parity-fixtures` / `yarn verify:parity` (sibling `waystone-swift`)

See [architecture.md](architecture.md), [parity.md](parity.md).