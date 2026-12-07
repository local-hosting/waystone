import type { MapCameraScopeViewport } from '@local-hosting/waystone/h3/map-camera-scope-cells';
import type { MapViewportSizePx } from '@local-hosting/waystone/h3/map-viewport-h3';
export type ResolveCommittedMapViewScopeViewportOptions = {
    savedCamera: MapCameraScopeViewport | null | undefined;
    liveCamera: MapCameraScopeViewport | null | undefined;
};
/** Committed viewport on the map — locker-saved camera only (never live tracking). */
export declare function resolveCommittedMapViewScopeViewport(options: ResolveCommittedMapViewScopeViewportOptions): MapCameraScopeViewport | null;
export type ResolveShowCommittedMapViewScopeOverlaysOptions = {
    savedCamera: MapCameraScopeViewport | null | undefined;
    viewportSizePx?: MapViewportSizePx | null;
};
export declare function hasMeasuredMapViewport(size: MapViewportSizePx | null | undefined): boolean;
/** Blue `ws-h3` overlays: locker-saved scope (always visible when a baseline exists). */
export declare function resolveShowCommittedMapViewScopeOverlays(options: ResolveShowCommittedMapViewScopeOverlaysOptions): boolean;
export type ResolveTentativeMapViewScopeViewportOptions = {
    savePreviewHover: boolean;
    liveCamera: MapCameraScopeViewport | null | undefined;
};
/** Gray live-scope preview while hovering Save map position. */
export declare function resolveTentativeMapViewScopeViewport(options: ResolveTentativeMapViewScopeViewportOptions): MapCameraScopeViewport | null;
