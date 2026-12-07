# UI events

Custom events use the `ws-*` prefix. Listed here so apps can integrate without reaching into internals.

## ws-map

| Event | When | Detail |
|-------|------|--------|
| `ws-map-ready` | Map initialized | `{ map, element }` |
| `ws-map-style-load` | Style finished loading | `{ map, element }` |
| `ws-map-freeze` | Map frozen (e.g. off-screen) | `{ map, element }` |
| `ws-map-unfreeze` | Map reactivated | `{ map, element }` |
| `ws-map-unload` | Map torn down | `{ map, element }` |
| `ws-map-failed` | Init or recovery failed | `{ element, error? }` |
| `ws-map-stuck` | Stuck on placeholder past timeout | `{ element }` |
| `ws-theme-change` | Theme changed | `{ theme, themeName }` |
| `ws-map-provider-change` | Map provider switch completed or failed | `{ success, provider, previousProvider, styleUrl?, map?, error?, element }` |
| `ws-map-moveend` | Camera finished moving | `{ map, element, bounds? }` |
| `ws-map-click` | Background click | `{ lngLat?, map, element, originalEvent? }` — cancelable |
| `ws-map-control-click` | Any MapLibre/Mapbox control button is clicked | `{ action?, button, map, element, originalEvent }` — cancelable |
| `ws-shared-point-selected` | Shared point selection changed | `{ sourceId, featureId, previousFeatureId, lngLat, map, element }` |
| `ws-feature-selection-changed` | Legacy selection via `__selected` on source | `{ sourceId, selectedId, previousSelectedId }` |
| `ws-point-click` | Click on shared point layer | `{ lngLat, features, sourceId, featureId, map, element, originalEvent }` — cancelable |
| `controls-visibility-change` | Controls visibility toggled | `{ visible }` |

Use `wsMap.on('moveend', handler)` / `wsMap.off(...)` or `addEventListener('ws-map-moveend', …)` — do not call `getMap().on` directly.

**Selection API:** `setSelectedPoint(sourceId, featureId)`, `clearSelectedPoint(sourceId)`.

**Popup close** (`ws-popup-closed` detail `reason`): `user` | `freeze` | `unload` | `clear-popups` | `restore-other-map` | `dma-pill` | `new-selection` | `programmatic`.

## ws-point

| Event | When | Detail |
|-------|------|--------|
| `point-created` | Layers added | `{ lat, lng, element }` |
| `ws-point-focus` | Selected | `{ pointId, pointName, title, lngLat, map, pointElement }` — cancelable |
| `ws-point-blur` | Deselected | `{ map }` — cancelable |
| `ws-point-hover` | Pointer entered | `{ pointId, pointName, lngLat, map, pointElement }` — cancelable |
| `ws-point-hover-end` | Pointer left | `{ map, pointElement }` — cancelable |
| `ws-point-data-changed` | Point data updated inside `ws-point-layer` | (no detail) |

## ws-layer / ws-point-layer

| Event | When | Detail |
|-------|------|--------|
| `ws-layer-click` | Feature clicked | `{ feature, lngLat, layerId, sourceId, originalEvent }` — cancelable |
| `ws-layer-mouseenter` | Pointer entered feature | `{ feature, lngLat, layerId, sourceId }` |
| `ws-layer-mouseleave` | Pointer left layer | `{ layerId, sourceId }` |
| `ws-layer-ready` | Dataset drawn | `{ dataset, sourceId, layerId, featureCount? }` |
| `ws-layer-shard` | Viewport shard rendered | `{ cellId?, featureCount, layer }` |

## ws-isochrone

| Event | When | Detail |
|-------|------|--------|
| `isochrone-loaded` | Rendered | `{ lat, lng, time, mode, data, element }` |
| `isochrone-error` | Failed | `{ error, lat, lng, time, mode, element }` |
| `ws-isochrone-hover` | Pointer entered fill | `{ lngLat, features, map, element }` — cancelable |
| `ws-isochrone-hover-end` | Pointer left fill | `{ map, element }` — cancelable |

## ws-popup

| Event | When | Detail |
|-------|------|--------|
| `popup-opened` | Shown | `{ lat, lng, content, element }` |
| `ws-popup-closed` | Closed | `{ popup, map, reason }` |

## Other elements

| Element | Event | Detail |
|---------|-------|--------|
| `ws-map-collection` | `map-collection-ready` | (no detail) |
| `ws-polygon` | `polygon-created` | `{ element, … }` |
| `ws-polyline` | `polyline-created`, `polyline-click` | |
| `ws-marker` | `marker-created`, `marker-click`, `marker-dragend` | |
| `ws-h3` | `h3-created` | |
| `ws-control-geolocate` | `geolocate`, `geolocate-error`, `track-user-location-start`, `track-user-location-end` | |

## Document events

| Event | Direction | Effect |
|-------|-----------|--------|
| `ws-clear-all-focus` | app → waystone | Clear all `ws-point` selection |
| `ws-clear-all-popups` | both | Close popups across maps |

## Demo performance logging

The demo workspace logs lifecycle, camera, provider, draw, and resource events with elapsed timing.
Open the browser console or read `window.__waystoneDemoPerformance.snapshot()` for an event summary.
Use `window.__waystoneDemoPerformance.clear()` to reset the recorded counters.

## Shared point layers

Import from `@local-hosting/waystone/ui/shared-points`:

- `createSharedPointLayersFromPaint` — first paint
- `syncExistingSharedPointLayers` — updates after source/layers exist
- `preloadSharedPointLayerStyles` — warm lazy chunk
