import type { MapCameraScopeViewport } from '@local-hosting/waystone/h3/map-camera-scope-cells';
import type { MapViewportSizePx } from '@local-hosting/waystone/h3/map-viewport-h3';
/** Outer `<gk-h3>` / pan-lock cell: saved camera zoom when present, else waystone geo-scope parent. */
export declare function resolveMapViewScopeOuterCell(geoScopeCell: string | null | undefined, scopeViewport: MapCameraScopeViewport | null | undefined, viewportSizePx?: MapViewportSizePx | null): string | null;
