import { isMapViewDirty } from '../../camera';
import type { MapRuntime } from '../../map-runtime';
import type { MapSessionState } from '../../../types/map-session';
import { cloneMapCamera, cloneMapSelection } from '../ports/map-persist-port';

export type DeriveMapSessionStateInput = {
  runtime: MapRuntime;
  savedCamera: MapSessionState['savedCamera'];
  hoverId: string | null;
  ready: boolean;
};

export function deriveMapSessionState(input: DeriveMapSessionStateInput): MapSessionState {
  const document = input.runtime.getSnapshot();
  const camera = cloneMapCamera(document.camera);
  const savedCamera = input.savedCamera ? cloneMapCamera(input.savedCamera) : null;
  const layers: MapSessionState['layers'] = {};
  for (const [id, layer] of Object.entries(document.layers)) {
    layers[id] = { ...layer };
  }

  return {
    mapId: document.id,
    camera,
    savedCamera,
    viewDirty: isMapViewDirty(camera, savedCamera),
    viewport: document.viewport ? { ...document.viewport } : null,
    hoverId: input.hoverId,
    selection: cloneMapSelection(document.selection),
    layers,
    theme: document.theme ?? 'light',
    provider: document.provider,
    ready: input.ready,
  };
}
