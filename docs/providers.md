# UI providers (map backends)

Map rendering only. HTTP geocoding, isochrones, and place search use `@local-hosting/waystone/service` and `src/providers/*` — see [architecture.md](architecture.md).

Swift mirror: [`waystone-swift/docs/providers.md`](../../waystone-swift/docs/providers.md).

## Platform matrix

| | TypeScript (`@local-hosting/waystone/ui`) | Swift (`waystone-swift`) |
|---|---------------------------|-------------------------|
| Primary GL backend | MapTiler (`@maptiler/sdk`) | Mapbox (`MapboxMaps`) |
| Alternate backend | Mapbox GL JS, Protomaps (`maplibre-gl`) | Apple MapKit |
| Static snapshot ids | `maptiler` \| `mapbox` | `mapbox` \| `apple` |
| Registry | `configure()`, `src/ui/providers/registry.ts` | `WaystoneMapProviderRegistry` |
| Env default | `WAYSTONE_MAP_PROVIDER`, `MAP_PROVIDER` (`@local-hosting/waystone/env`) | same + `Info.plist` |
| Per-map override | `<gk-map provider="…">` | `MapContentRequest.mapProviderId` |

Default on web: **maptiler** (`resolveMapProviderIdFromEnv` in `@local-hosting/waystone/env`). Default on Swift: **mapbox**.

## Protomaps

Interactive basemap on web. Static snapshots stay `maptiler` or `mapbox`.

```html
<gk-map provider="protomaps" api-key="YOUR_KEY" lat="40.71" lng="-74.01" zoom="11"></gk-map>
```

```typescript
configure({ protomaps: { apiKey: 'YOUR_KEY' } });
ensureMapReady({ provider: 'protomaps', protomaps: { apiKey: 'YOUR_KEY' } });
```

Hosted styles come from `https://api.protomaps.com/styles/v5/{flavor}/{lang}.json`. Theme names `dataviz` and `dataviz-dark` map to the `white` and `black` flavors. A self-hosted archive uses `pmtilesUrl` (or the `pmtiles-url` attribute) and the `pmtiles://` protocol.

Env: `WAYSTONE_MAP_PROVIDER=protomaps` and `PROTOMAPS_KEY` (alias `WAYSTONE_PROTOMAPS_KEY`). When that key is the only map key present, provider resolution selects `protomaps`.

## Credential requirements

| Provider | Required configuration |
|---|---|
| MapTiler | `apiKey`, or an explicit style URL |
| Mapbox | `accessToken`, or a per-map `accessToken` |
| Protomaps | `apiKey`, `styleUrl`, or `pmtilesUrl` |

MapTiler and Mapbox stock style names do not activate without credentials.

## Runtime surfaces

| Backend | TypeScript path | Swift |
|---------|-----------------|-------|
| MapTiler | `src/ui/providers/maptiler-provider.ts` | — |
| Mapbox GL | `src/ui/providers/mapbox-provider.ts` | `WaystoneUIMapbox/` |
| Protomaps | `src/ui/providers/protomaps-provider.ts` | — |
| Apple Maps | — | `WaystoneUI/Providers/Apple/` |
| Bootstrap | `ensureMapReady` (`@local-hosting/waystone/ui/bootstrap/ensure-map-ready`) | `WaystoneMapBootstrap.prepare()` |

## Choropleth fills

Semi-transparent polygon fills can show triangulation artifacts. Use `buildChoroplethFillPaint` from `@local-hosting/waystone/ui/choropleth-fill-paint` for fill layers on admin boundaries and regions.
