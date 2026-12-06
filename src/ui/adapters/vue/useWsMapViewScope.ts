import { computed, ref, shallowRef, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import type { MapCameraScopeViewport } from '@local-hosting/waystone/h3/map-camera-scope-cells';
import type { MapViewportSizePx } from '@local-hosting/waystone/h3/map-viewport-h3';

import {
  bindMapViewScopeSaveHover,
  mapViewScopeControlActionsJson,
  resolveCommittedMapViewScopeViewport,
  viewScopeCells,
  hasMeasuredMapViewport,
  resolveShowCommittedMapViewScopeOverlays,
  resolveTentativeMapViewScopeViewport,
} from '../../map-view-scope';
import type { ViewScopeCells } from '../../map-view-scope/resolve-map-view-scope-cells';
import {
  coreWsH3PaintForTheme,
  outerRegionWsH3PaintForTheme,
  tentativeInnerWsH3PaintForTheme,
  tentativeOuterWsH3PaintForTheme,
} from '../../utils/ws-h3-scope-paint';
import { syncWsH3PaintAttributes } from '../../utils/sync-ws-map-child-attributes';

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
export function useWsMapViewScope(options: UseWsMapViewScopeOptions): UseWsMapViewScopeReturn {
  const savePreviewHover = ref(false);

  const committedScopeViewport = computed(() =>
    resolveCommittedMapViewScopeViewport({
      savedCamera: options.savedCamera.value,
      liveCamera: options.liveCamera.value,
    }),
  );

  const tentativeScopeViewport = computed(() =>
    resolveTentativeMapViewScopeViewport({
      savePreviewHover: savePreviewHover.value,
      liveCamera: options.liveCamera.value,
    }),
  );

  const viewportSizePx = computed(() => options.viewportSizePx?.value ?? null);

  const showCommittedScopeOverlays = computed(() =>
    resolveShowCommittedMapViewScopeOverlays({
      savedCamera: options.savedCamera.value,
      viewportSizePx: viewportSizePx.value,
    }),
  );

  const committedScopeCells = computed(() => {
    if (!showCommittedScopeOverlays.value) {
      return { inner: null, outer: null, source: 'none' as const };
    }
    return viewScopeCells(
      options.geoScopeCell.value,
      committedScopeViewport.value,
      viewportSizePx.value,
    );
  });

  const innerH3Cell = computed(() => committedScopeCells.value.inner);
  const outerH3Cell = computed(() => committedScopeCells.value.outer);

  const tentativeScopeCells = computed(() => {
    if (!tentativeScopeViewport.value) {
      return { inner: null, outer: null, source: 'none' as const };
    }
    return viewScopeCells(
      options.geoScopeCell.value,
      tentativeScopeViewport.value,
      viewportSizePx.value,
      options.tentativeAnchorLngLat?.value ?? null,
    );
  });

  const tentativeInnerH3Cell = computed(() => tentativeScopeCells.value.inner);
  const tentativeOuterH3Cell = computed(() => tentativeScopeCells.value.outer);

  const showTentativeScopePreview = computed(
    () => Boolean(tentativeScopeViewport.value) && hasMeasuredMapViewport(viewportSizePx.value),
  );

  const showViewActions = computed(
    () => options.viewDirty.value && Boolean(options.controlsEnabled.value),
  );

  const viewActionsJson = computed(() => mapViewScopeControlActionsJson());

  const accent = computed(() => options.accentHex?.value ?? null);
  const theme = computed(() => options.theme.value);

  const committedCorePaint = computed(() => coreWsH3PaintForTheme(theme.value, accent.value));
  const committedOuterPaint = computed(() => outerRegionWsH3PaintForTheme(theme.value, accent.value));
  const tentativeInnerPaint = computed(() => tentativeInnerWsH3PaintForTheme(theme.value));
  const tentativeOuterPaint = computed(() => tentativeOuterWsH3PaintForTheme(theme.value));

  const committedInnerWsH3El = shallowRef<HTMLElement | null>(null);
  const committedOuterWsH3El = shallowRef<HTMLElement | null>(null);
  const tentativeInnerWsH3El = shallowRef<HTMLElement | null>(null);
  const tentativeOuterWsH3El = shallowRef<HTMLElement | null>(null);

  watch(
    options.wsMapEl,
    (host, _prev, onCleanup) => {
      if (options.trackSaveControlHover === false) return;
      onCleanup(
        bindMapViewScopeSaveHover(host, (active) => {
          savePreviewHover.value = active;
        }),
      );
    },
    { immediate: true },
  );

  watch(options.viewDirty, (dirty) => {
    if (!dirty) savePreviewHover.value = false;
  });

  watch(
    [committedInnerWsH3El, committedCorePaint, innerH3Cell],
    () => {
      if (!innerH3Cell.value) return;
      syncWsH3PaintAttributes(committedInnerWsH3El.value, committedCorePaint.value);
    },
    { immediate: true },
  );

  watch(
    [committedOuterWsH3El, committedOuterPaint, outerH3Cell],
    () => {
      if (!outerH3Cell.value) return;
      syncWsH3PaintAttributes(committedOuterWsH3El.value, committedOuterPaint.value);
    },
    { immediate: true },
  );

  watch(
    [tentativeInnerWsH3El, tentativeInnerPaint, tentativeInnerH3Cell],
    () => {
      if (!tentativeInnerH3Cell.value) return;
      syncWsH3PaintAttributes(tentativeInnerWsH3El.value, tentativeInnerPaint.value);
    },
    { immediate: true },
  );

  watch(
    [tentativeOuterWsH3El, tentativeOuterPaint, tentativeOuterH3Cell],
    () => {
      if (!tentativeOuterH3Cell.value) return;
      syncWsH3PaintAttributes(tentativeOuterWsH3El.value, tentativeOuterPaint.value);
    },
    { immediate: true },
  );

  function clearSavePreviewHover(): void {
    savePreviewHover.value = false;
  }

  const scopeSource = computed(() => committedScopeCells.value.source);
  const previewScopeSource = computed(() => tentativeScopeCells.value.source);

  return {
    savePreviewHover,
    committedScopeViewport,
    scopeSource,
    previewScopeSource,
    innerH3Cell,
    outerH3Cell,
    tentativeInnerH3Cell,
    tentativeOuterH3Cell,
    showCommittedScopeOverlays,
    showTentativeScopePreview,
    showViewActions,
    viewActionsJson,
    committedInnerWsH3El,
    committedOuterWsH3El,
    tentativeInnerWsH3El,
    tentativeOuterWsH3El,
    clearSavePreviewHover,
  };
}