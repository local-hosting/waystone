# Changelog

## 0.5.15

- Skip Mapbox `isStyleLoaded()` until a style document exists, so map boot and HMR teardown no longer warn.

## 0.5.14

- Keep `ws-point` layers through disconnect, reconnect, and zoom.

## 0.5.13

- Add world-fit, country outlines, and place H3 layers.
- Keep `ws-point` markers on named lat/lng, and export centroid, nearest haversine, and map point helpers.

## 0.5.12

- Load only the selected map provider, with Mapbox-only entries that keep MapTiler and MapLibre out of the bundle.

## 0.5.11

- Save map positions through a host-provided storage port, and show Save map position on `ws-control-actions` after the view moves.

## 0.5.10

- Serve the MapLibre tile worker from Waystone-owned app assets so GitHub Pages and bundled hosts can decode tiles without a public `/node_modules` URL.

## 0.5.9

- Add named map color schemes that recolor the basemap and keep the logger theme in sync.
- Add Overture places search, tile overlays, and an Overture basemap provider.
- Add layer cluster, vector tiles, H3 point counts, and reach polygons.
- Size one H3 cell to the visible map frame and keep the outside mask in sync with the cell.
- Recover map style loads when style events were missed, including H3 data set before the style loaded.
- `ws-control-fullscreen`: resolve `container` via closest/querySelector so hosts can target `.map-shell` for computer/display fullscreen.
- `ws-control-fullscreen`: pop-out icon (rectangle + diagonal arrow) for display fullscreen; distinct from in-app expand.
- Fullscreen pop icon: raise selector weight + `!important` so Mapbox stock sprites do not win.
- `ws-map` `controls-always`: keep control chrome visible without click-to-select (expanded / display fullscreen hosts).
- Navigation control: enable compass pitch visualization by default (bearing + pitch).
- Fix Mapbox `NavigationControl` silently skipped — `_rotateCompassArrow` is shared with MapLibre and is not a cross-SDK reject signal.

## 0.5.8

- Collapse the map layer control to one saved H3 toggle.
- Add a framework-neutral map session view-model, view binders, and Vue/React/Svelte adapters.
- Remove the retired CDN application and ETL package from Waystone.
- Add provider-neutral directions routing and MCP route/isochrone tools; share isochrone fetching, caching, and prefetching across UI consumers.

## 0.5.5

- Publish the `./ui/bootstrap/vite-ws-map-hmr` and `./ui/bind-ws-map-theme-refresh` entrypoints for npm consumers.
- Allow applications to route prefetched web tiles through their own service worker for cache-first map requests.
- Fix throttling of map URL history updates.

## 0.5.4

- Add README badges and the Waystone map banner to the repository and npm package so npm renders the images.

## 0.4.17

- **Publish maptiler / mapbox / google provider dists** (same pattern as foursquare) and include them in the npm pack.
- Root exports `./maptiler`, `./mapbox`, `./google` point at built `dist/` (with `source` for local development).
- `plugin-loaders` dynamic-imports those package exports; post-build rewrite turns them into relatives under `providers/*/dist`, so consumer Rollup resolves real files.

## 0.4.16

Interim publish: package-export plugin loaders with `@vite-ignore` (insufficient for consumer Rollup when provider exports were still stripped). Superseded by **0.4.17**.

## 0.4.15

Supply-chain and install surface (Socket / npm dependency graph):

- **Optional peers** (install when you use the feature): `mapbox-gl`, `@maptiler/sdk`, `@protomaps/basemaps`, `@turf/buffer`.
- Default runtime install keeps **MapLibre** + **pmtiles** and the slim **@turf/\*** set used by `@local-hosting/waystone/core/turf`.
- Removed unused npm deps: **`shapefile`** (and transitive **`text-encoding`**), **`@turf/boolean-contains`**, **`@turf/convex`**.
- **`@types/geojson`** is no longer a published runtime dependency.
- CI: `check-turf-deps` and `check-map-provider-deps` keep manifests aligned with imports.

**Consumer action:** if you use Mapbox, MapTiler, Protomaps, or Turf line/polygon buffer APIs, add the matching optional peers to your app’s `dependencies`.

## 0.4.14

Patch release on npmjs (prior tarball layout).