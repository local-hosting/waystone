import type { MapSession, MapSessionView } from '@local-hosting/waystone/core/map-session';
import {
  bindMapSessionCamera,
  createMapSessionCameraView,
  type MapSessionCameraMap,
} from './camera/bind-map-session-camera';
import {
  bindMapSessionLayers,
  createMapSessionLayerView,
  type MapSessionLayerElement,
  type MapSessionLayerMap,
} from './layers/bind-map-session-layers';
import {
  bindMapSessionSelection,
  createMapSessionSelectionView,
  type MapSessionSelectionElement,
} from './selection/bind-map-session-selection';
import { bindMapSessionViewport } from './viewport/bind-map-session-viewport';
import {
  bindMapShellResize,
  type MapShellResizeTarget,
  type ResizableSessionMap,
} from './viewport/bind-map-shell-resize';

export type BindMapSessionViewOptions = {
  session: MapSession;
  map: MapSessionCameraMap & MapSessionLayerMap & ResizableSessionMap;
  element?: (HTMLElement & MapSessionSelectionElement & MapSessionLayerElement) | null;
  shell?: (MapShellResizeTarget & HTMLElement) | null;
};

export function createMapSessionView(
  map: BindMapSessionViewOptions['map'],
  element?: BindMapSessionViewOptions['element'],
): MapSessionView {
  return {
    ...createMapSessionCameraView(map),
    ...createMapSessionSelectionView(element),
    ...createMapSessionLayerView(map, element),
  };
}

/** Bind a live map view to a session. Returns teardown. */
export function bindMapSessionView(options: BindMapSessionViewOptions): () => void {
  const { session, map, element, shell } = options;
  session.attachView(createMapSessionView(map, element));

  const unbinders = [
    bindMapSessionCamera(session, map),
    bindMapSessionViewport(session, map),
    bindMapSessionLayers(session, map, element),
  ];
  if (element) unbinders.push(bindMapSessionSelection(session, element));
  if (shell) unbinders.push(bindMapShellResize(shell, () => map, element ?? shell));

  return () => {
    for (const unbind of unbinders) unbind();
    session.detachView();
  };
}
