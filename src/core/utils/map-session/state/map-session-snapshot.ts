import type { MapSessionState } from '../../../types/map-session';
import { cloneMapCamera, cloneMapSelection } from '../ports/map-persist-port';

export function snapshotMapSessionState(state: MapSessionState): MapSessionState {
  const layers: MapSessionState['layers'] = {};
  for (const [id, layer] of Object.entries(state.layers)) {
    layers[id] = { ...layer };
  }
  return {
    mapId: state.mapId,
    camera: cloneMapCamera(state.camera),
    savedCamera: state.savedCamera ? cloneMapCamera(state.savedCamera) : null,
    viewDirty: state.viewDirty,
    viewport: state.viewport ? { ...state.viewport } : null,
    hoverId: state.hoverId,
    selection: cloneMapSelection(state.selection),
    layers,
    theme: state.theme,
    provider: state.provider,
    ready: state.ready,
  };
}
