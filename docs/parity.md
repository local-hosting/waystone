# TypeScript ↔ Swift parity

Canonical Swift notes: [`waystone-swift/docs/parity.md`](../../waystone-swift/docs/parity.md).

## Module map

Layer overview (detail: cheat sheet below and [`waystone-swift/docs/module-map.md`](../../waystone-swift/docs/module-map.md)):

| Layer | TypeScript | Swift |
|-------|------------|-------|
| Core utils | `src/core/utils/*` | `WaystoneCore` |
| H3 | `src/h3/src/` | `WaystoneCore` H3 subset |
| Turf | `src/core/utils/turf/` | `WaystoneCore/Utils/*` |
| Contract | `src/core/contract/` | `WaystoneContract` |
| UI | `src/ui/` | `WaystoneUI`, `WaystoneUIMapbox` |
| Env | `src/env/src/` | — |
| Services | `src/service/`, `src/providers/*/` | — |

## Fixture contract

- **File:** `waystone-swift/Tests/WaystoneCoreTests/Fixtures/parity-fixtures.json`
- **Full verify:** `bash waystone/src/core/scripts/verify-parity.sh` from repo root, or `yarn verify:parity` from `waystone/`
- **Export only:** `yarn link-self` in `waystone/`, then `yarn build:h3 && yarn build:core:bundle`, then `node waystone/src/core/scripts/export-parity-fixtures.mjs` → fixture path above
- **Drift check:** `yarn link-self` (if needed), then `node waystone/src/core/scripts/check-parity-fixtures.mjs` from `waystone/src/core/` (after core dist exists)

## API cheat sheet (cross-platform)

Use **Waystone wrappers** on both platforms for behavior locked by `parity-fixtures.json`. Both Tier 1.5 stacks use Turf (Turf.js on Node, [turf-swift](https://github.com/mapbox/turf-swift) on Swift via `TurfBridge`).

### Package imports

| Concern | TypeScript | Swift |
|---------|------------|--------|
| Core geo (Tier 1) | `@local-hosting/waystone/core/bounds`, `…/bearing`, `…/distance`, `…/coordinates`, `…/geohash`, `…/geojson` | `import WaystoneCore` → `BoundsCalculator`, `Bearing`, `Distance`, `Coordinates`, `Geohash`, `GeoJSON*` |
| H3 | `@local-hosting/waystone/h3` | `WaystoneCore` → `H3` |
| Turf bucket (Tier 1.5) | `@local-hosting/waystone/core/turf` | `WaystoneCore` → `Containment`, `Centroid`, `Area`, `Length`, `Buffer`, `Conversions`, `BoundsGeo`, `CoordinateExtraction` |
| Map contract (Tier 2) | `@local-hosting/waystone/core/contract` | `WaystoneContract` |
| Map UI (Tier 2) | `@local-hosting/waystone/ui` | `WaystoneUI`, `WaystoneUIMapbox` |

**Import convention (TypeScript):** Tier 1 geo → `@local-hosting/waystone/core/*` and `@local-hosting/waystone/h3`. Turf-backed measure/contain/center-on-geometry → prefer **`@local-hosting/waystone/core/turf`** (also re-exports `getCenter`, Node-only line/polygon buffers).

### Call style

| TypeScript | Swift |
|------------|--------|
| Curried helpers: `midpoint(from)(to)`, `pointInPolygon(point)(polygon)` | Same **export names** as top-level functions / mirrored files under `WaystoneCore/Utils/*` and `WaystoneContract/Offline.swift`, plus static methods: `Bearing.midpoint(from:to:)`, `Containment.isPointInPolygon(_:polygon:)` |
| `[lat, lon]` tuples / `LatLon` objects per export | `LatLon(latitude:longitude:)` and `[Double]` bounds `[minLon, minLat, maxLon, maxLat]` |

### Tier 1 — same fixtures

| TypeScript (typical import path) | Swift |
|----------------------------------|--------|
| `calculateCenterAndZoom`, `calculateZoomFromBounds`, `getBounds`, `getCenter` — `@local-hosting/waystone/core/bounds` | `BoundsCalculator.*`, `BoundsGeo.getBounds(from:)`, **`BoundsGeo.getCenter(from:)`** (Turf bbox center, like `@turf/center`) |
| `haversineMeters`, `withinDistance` — `…/core/distance` | `Distance.haversineMeters(from:to:)`, `.withinDistance(_:from:to:)` |
| `bearing`, `finalBearing`, `midpoint`, `destinationMeters` — `…/core/bearing` | `Bearing.initial(from:to:)`, `.final(from:to:)`, `.midpoint(from:to:)`, `.destinationMeters(from:distance:bearingDegrees:)` |
| `isValidCoordinate`, `toLatLon`, `toLonLat` — `…/core/coordinates` | `Coordinates.isValid`, `.toLatLon`, `.toLonLat`, array helpers |
| `coordinatesToH3`, `h3ToParent`, … — `@local-hosting/waystone/h3` | `H3.coordinatesToCell`, `.parent(of:resolution:)`, `.children`, `.neighbors`, … |
| `encodeGeohash`, `decodeGeohash`, … — `…/core/geohash` | `Geohash.encode`, `.decode`, `.bounds`, `.neighbors`, `.isValid` |
| `getFeatureId`, `validateGeoJSON`, `repairGeometry` — `…/core/geojson` | `GeoJSONHelpers`, `GeoJSONValidation`, `GeoJSONRepair` |

Example (center + distance):

```ts
import { calculateCenterAndZoom } from '@local-hosting/waystone/core/bounds';
import { haversineMeters } from '@local-hosting/waystone/core/distance';

const { center, zoom } = calculateCenterAndZoom([-74.1, 40.6, -73.9, 40.8]);
const meters = haversineMeters([40.7128, -74.006], [34.0522, -118.2437]);
```

```swift
import WaystoneCore

let centerZoom = BoundsCalculator.centerAndZoom(from: [-74.1, 40.6, -73.9, 40.8])
let meters = Distance.haversineMeters(
    from: LatLon(latitude: 40.7128, longitude: -74.006),
    to: LatLon(latitude: 34.0522, longitude: -118.2437)
)
```

### Tier 1.5 — `@local-hosting/waystone/core/turf` ↔ WaystoneCore + turf-swift

| TypeScript (`core/turf` barrel) | Swift |
|-----------------------------------|--------|
| `isPointInPolygon`, `boundsContains`, `boundsIntersects` | `Containment.isPointInPolygon`, `.isPointInBounds`, `.doBoundsIntersect` |
| `polygonCentroid`, `pointsCentroid` | `Centroid.polygonCentroid`, `.pointsCentroid` |
| `polygonArea`, `boundsArea` | `Area.polygonArea`, `.boundsArea` |
| `lineLengthMeters`, `perimeterMeters` | `Length.lineLengthMeters`, `.perimeterMeters` |
| `bufferPoint` | `Buffer.bufferPoint` |
| `toDMS`, `fromDMS`, `coordinatesToDMS` | `Conversions.toDMS`, `.fromDMS`, `.coordinatesToDMS` |
| `bboxToPolygon`, `getBounds(geometry)` | `BoundsGeo.bboxToPolygon`, `.getBounds(from:)`, `.getCenter(from:)` |
| `bufferLine`, `bufferPolygon`, `buffer` — `@local-hosting/waystone/core/turf` (Node) | Swift: unsupported — use Node or `Buffer.bufferPoint` only |
| `detectAndConvertCoordinateFormat`, `extractCoordinates` | `CoordinateExtraction.*` |

Example (containment + point buffer):

```ts
import { isPointInPolygon, bufferPoint } from '@local-hosting/waystone/core/turf';

const inside = isPointInPolygon([40.705, -74.008])(polygon);
const circle = bufferPoint([40.7128, -74.006], 500);
```

```swift
import WaystoneCore

let inside = Containment.isPointInPolygon(point, polygon: polygon)
let circle = try Buffer.bufferPoint(point, radiusMeters: 500)
```

**Cross-platform Turf rules**

- Import **`@local-hosting/waystone/core/turf`** on Node for containment, measure, **`getCenter`**, **`getBounds(geometry)`**, and point buffers; line/polygon buffers are exported there too (**Node-only**).
- Prefer **`bufferPoint` only** for shared geometry; Swift throws on line/polygon buffer.
- Expect **small numeric drift** on area/length/point-buffer rings; fixtures use looser epsilons than Tier 1.
- Do not rely on raw `@turf/*` or `import Turf` for parity claims — use the Waystone modules above.

### Tier 2 — conceptual mirror (no fixture suite)

| TypeScript | Swift |
|------------|--------|
| `ensureMapReady`, map bootstrap | `WaystoneMapBootstrap`, `WaystoneMapLifecycle` |
| placeholder / snapshot / live phases | `MapContentPhase`, `MapContentPhaseResolver`, `WaystoneMapContentWithLifecycle` |
| `WaystoneMapLifecycleConstants` / freeze timing | `WaystoneMapLifecycleConstants`, `WaystoneMapLifecycle` |

Detail: [`waystone-swift/docs/parity.md`](../../waystone-swift/docs/parity.md) (providers, platforms, v5 helpers).

### Node-only (do not expect on Swift)

`@local-hosting/waystone/service`, `@local-hosting/waystone/crosswalk`, MCP map tools, extended Turf (union, difference, simplify, clustering), `bufferLine` / `bufferPolygon`.

## Tiers

| Tier | Scope | Parity |
|------|-------|--------|
| 1 | Bounds, distance, bearing, coordinates, geohash, GeoJSON | Shared fixtures |
| 1 | H3 (`@local-hosting/waystone/h3`) | Shared fixtures where Swift implements H3 |
| 1.5 | `@local-hosting/waystone/core/turf` | Shared fixtures; Swift line/polygon buffers unsupported |
| 2 | Offline policy numbers in `@local-hosting/waystone/core/contract` | Shared fixtures (`offline` in `parity-fixtures.json`) |
| 2 | `ensureMapReady` (`@local-hosting/waystone/ui`), lifecycle timing | Conceptual mirror |
| 3 | Service registry, MCP tools, extended Turf, `@local-hosting/waystone/crosswalk` | Node-only |

**Epsilon:** lat/lon ±0.0001; H3 and geohash ids exact match.

## Known differences

- `getCenter` on bounds and coordinate sets uses Turf bbox center on both sides (`BoundsGeo.getCenter` ↔ `@turf/center` via `get-center.ts`). For exotic feature collections, validate in app tests if you need centroid vs bbox center.
- `fitViewport(mapSize:)` is Swift-only size-aware zoom.
- Node helpers are curried; Swift uses named parameters.

## Saved map positions

Both platforms support explicit saving through a host-provided storage port.

| Platform | Storage port | Controller | Control |
| --- | --- | --- | --- |
| TypeScript | `MapCameraPersistPort` (`@local-hosting/waystone/core/map-session`) | `createSavedMapCamera` | `<ws-control-actions>` with the `savedCamera` property |
| Swift | `MapCameraPersistPort` (`WaystoneContract`) | `WaystoneSavedCameraStore` and `WaystoneMapController` | `WaystoneMapControls`, with `.waystoneSavedCameras(_:mapID:)` on the map |

Moving the map marks the view as changed. Storage is written only when the user saves, and the saved camera changes only after a successful write. Shared comparison cases are in `src/core/tests/unit/map-session/saved-map-camera-fixtures.json` and `waystone-swift/Tests/WaystoneCoreTests/Fixtures/saved-map-camera-fixtures.json`.
