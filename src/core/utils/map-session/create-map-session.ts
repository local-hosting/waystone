import type { MapCameraMotion } from '../camera';
import type { MapDocument, MapViewAdapter } from '../map-runtime';
import { createMapRuntime, type MapRuntime } from '../map-runtime';
import type {
  CreateMapSessionOptions,
  MapSession,
  MapSessionListener,
  MapSessionState,
  MapSessionView,
} from '../../types/map-session';
import { dispatchMapSessionIntent } from './intents/dispatch-map-session-intent';
import { applyCameraIntent } from './intents/camera-intents';
import { applySelectionIntent } from './intents/selection-intents';
import { createMapSessionContext } from './map-session';
import { cloneMapCamera } from './ports/map-persist-port';
import { deriveMapSessionState } from './state/derive-map-session-state';
import { snapshotMapSessionState } from './state/map-session-snapshot';

function createRuntimeView(view: MapSessionView): MapViewAdapter {
  return {
    apply: (document: MapDocument, change) => {
      const type = change?.event.type;
      const patch = change?.event.patch as {
        immediate?: boolean;
        duration?: number;
        easing?: MapCameraMotion;
        id?: string;
        visible?: boolean;
      } | undefined;
      if (
        type === 'camera.set' ||
        type === 'camera.fitBounds' ||
        type === 'map.undo' ||
        type === 'provider.set' ||
        type === 'map.provider.synced'
      ) {
        view.applyCamera?.(cloneMapCamera(document.camera), {
          immediate: patch?.immediate,
          duration: typeof patch?.duration === 'number' ? patch.duration : undefined,
          ...(patch?.easing ? { easing: patch.easing } : {}),
        });
      }
      if (
        type === 'selection.set' ||
        type === 'selection.clear' ||
        type === 'map.undo'
      ) {
        view.applySelection?.(document.selection ?? null);
      }
      if (type === 'layer.setVisibility' && patch?.id != null && patch.visible != null) {
        view.applyLayerVisibility?.(patch.id, patch.visible);
      }
      if (type === 'theme.set' || type === 'map.undo') {
        view.applyTheme?.(document.theme ?? 'light');
      }
    },
    readCamera: () => view.readCamera?.() ?? null,
    readViewport: () => view.readViewport?.() ?? null,
  };
}

function applyAttachedView(view: MapSessionView, runtime: MapRuntime): void {
  const document = runtime.getSnapshot();
  view.applyCamera?.(cloneMapCamera(document.camera), { immediate: true });
  view.applySelection?.(document.selection ?? null);
  for (const layer of Object.values(document.layers)) {
    view.applyLayerVisibility?.(layer.id, layer.visible);
  }
  if (document.theme) view.applyTheme?.(document.theme);
}

export function createMapSession(options: CreateMapSessionOptions): MapSession {
  const runtime = createMapRuntime({ document: options.document, mode: 'ui' });
  const { context, setView } = createMapSessionContext({
    runtime,
    ports: options.ports ?? {},
    focus: options.focus ?? {},
    initialSavedCamera: options.document.camera,
  });

  const listeners = new Set<MapSessionListener>();
  let disposed = false;

  const readState = (): MapSessionState =>
    snapshotMapSessionState(
      deriveMapSessionState({
        runtime,
        savedCamera: context.getSavedCamera(),
        hoverId: context.getHoverId(),
        ready: context.getReady(),
      }),
    );

  const notify = (): void => {
    const state = readState();
    for (const listener of listeners) listener(snapshotMapSessionState(state));
  };

  const assertOpen = (): void => {
    if (disposed) throw new Error('Map session is disposed');
  };

  const session: MapSession = {
    getState: () => {
      assertOpen();
      return readState();
    },
    getRuntime: () => {
      assertOpen();
      return runtime;
    },
    readCamera: () => {
      assertOpen();
      return context.getView()?.readCamera?.() ?? null;
    },
    stopCamera: () => {
      assertOpen();
      context.getView()?.stopCamera?.();
    },
    subscribe(listener) {
      assertOpen();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async dispatch(intent) {
      assertOpen();
      await dispatchMapSessionIntent(context, intent);
      notify();
      return readState();
    },
    async hydrate() {
      assertOpen();
      await applyCameraIntent(context, { type: 'camera.restore' });
      await applySelectionIntent(context, { type: 'selection.restore' });
      const view = context.getView();
      if (view) applyAttachedView(view, runtime);
      notify();
      return readState();
    },
    attachView(view) {
      assertOpen();
      setView(view);
      runtime.attachView(createRuntimeView(view));
      applyAttachedView(view, runtime);
      context.setReady(true);
      notify();
    },
    detachView() {
      assertOpen();
      setView(null);
      runtime.detachView();
      context.setReady(false);
      notify();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      setView(null);
      runtime.detachView();
    },
  };

  return session;
}
