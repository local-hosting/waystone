import { type ComputedRef, type Ref, type ShallowRef } from 'vue';
import type { MapCameraScopeViewport } from '@local-hosting/waystone/h3/map-camera-scope-cells';
import type { MapViewportSizePx } from '@local-hosting/waystone/h3/map-viewport-h3';
import type { ViewScopeCells } from '../../map-view-scope/resolve-map-view-scope-cells';
export type UseWsMapViewScopeOptions = {
    wsMapEl: Ref<HTMLElement | null>;
    geoScopeCell: Ref<string | null | undefined>;
    savedCamera: Ref<MapCameraScopeViewport | null | undefined>;
    liveCamera: Ref<MapCameraScopeViewport | null | undefined>;
    viewDirty: Ref<boolean>;
    controlsEnabled: Ref<boolean> | ComputedRef<boolean>;
    theme: Ref<string> | ComputedRef<string>;
    accentHex?: Ref<string | null | undefined> | ComputedRef<string | null | undefined>;
    /** Live map canvas size — outer shell fits the visible map frame when set. */
    viewportSizePx?: Ref<MapViewportSizePx | null | undefined>;
    /** Save-hover / live pointer anchor for hover `ws-h3` pair (lng, lat). */
    tentativeAnchorLngLat?: Ref<readonly [number, number] | null | undefined>;
    /** When false, skip pointer hover on the save control (click-to-arm hosts). */
    trackSaveControlHover?: boolean;
};
export type UseWsMapViewScopeReturn = {
    savePreviewHover: Ref<boolean>;
    committedScopeViewport: ComputedRef<MapCameraScopeViewport | null>;
    innerH3Cell: ComputedRef<string | null>;
    outerH3Cell: ComputedRef<string | null>;
    tentativeInnerH3Cell: ComputedRef<string | null>;
    tentativeOuterH3Cell: ComputedRef<string | null>;
    showCommittedScopeOverlays: ComputedRef<boolean>;
    showTentativeScopePreview: ComputedRef<boolean>;
    showViewActions: ComputedRef<boolean>;
    viewActionsJson: ComputedRef<string>;
    committedInnerWsH3El: ShallowRef<HTMLElement | null>;
    committedOuterWsH3El: ShallowRef<HTMLElement | null>;
    tentativeInnerWsH3El: ShallowRef<HTMLElement | null>;
    tentativeOuterWsH3El: ShallowRef<HTMLElement | null>;
    scopeSource: ComputedRef<ViewScopeCells['source']>;
    previewScopeSource: ComputedRef<ViewScopeCells['source']>;
    clearSavePreviewHover: () => void;
};
/**
 * Map view-scope UI: save/snap control visibility, committed vs tentative `ws-h3` overlays.
 * Persistence stays in the host (`commit` / `revert` handlers on `ws-control-actions`).
 */
export declare function useWsMapViewScope(options: UseWsMapViewScopeOptions): UseWsMapViewScopeReturn;
