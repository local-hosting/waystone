import type { MapSession } from '../../types/map-session';
import type { MapReplayFrame } from '../../types/replay';
import { cloneMapCamera } from '../map-session/ports/map-persist-port';

export async function applyMapReplayFrame(
  session: MapSession,
  frame: MapReplayFrame,
): Promise<void> {
  await session.dispatch({
    type: 'camera.move',
    camera: cloneMapCamera(frame.camera),
    immediate: true,
  });
  await session.dispatch({ type: 'viewport.set', viewport: frame.viewport });
  await removeMissingLayers(session, frame);
  for (const layer of Object.values(frame.layers)) {
    await session.dispatch({ type: 'layer.upsert', layer: { ...layer } });
  }
  if (frame.selection) {
    await session.dispatch({
      type: 'selection.select',
      id: frame.selection.id,
      kind: frame.selection.kind,
      coordinates: frame.selection.coordinates,
      properties: frame.selection.properties,
    });
  } else {
    await session.dispatch({ type: 'selection.clear' });
  }
  await session.dispatch({ type: 'theme.set', theme: frame.theme });
}

async function removeMissingLayers(session: MapSession, frame: MapReplayFrame): Promise<void> {
  for (const id of Object.keys(session.getState().layers)) {
    if (frame.layers[id]) continue;
    await session.getRuntime().execute({ type: 'layer.remove', id }, { source: 'ui' });
  }
}
