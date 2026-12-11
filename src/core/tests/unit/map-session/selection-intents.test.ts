import { describe, expect, it } from 'vitest';
import type { MapDocument } from '../../../utils/map-runtime';
import { createMapSession } from '../../../utils/map-session';
import {
  createMemoryMapPersistPort,
  createMemoryMapSelectionPort,
} from '../../../utils/map-session/ports/memory-map-ports';

function document(): MapDocument {
  return {
    id: 'selection-map',
    camera: { center: [-74, 40.7], zoom: 12, pitch: 0, bearing: 0 },
    layers: {},
    sources: {},
  };
}

describe('selection intents', () => {
  it('tracks hover independently of selection', async () => {
    const session = createMapSession({ document: document() });
    await session.dispatch({ type: 'selection.hover', id: 'place-1' });
    expect(session.getState().hoverId).toBe('place-1');
    expect(session.getState().selection).toBeNull();
    session.dispose();
  });

  it('resolves selection through the selection port and persists it', async () => {
    const persist = createMemoryMapPersistPort();
    const selection = createMemoryMapSelectionPort((id, kind) => ({
      id,
      kind: kind ?? 'place',
      properties: { name: 'Harbor' },
    }));
    const session = createMapSession({
      document: document(),
      ports: { persist, selection },
    });

    await session.dispatch({
      type: 'selection.select',
      id: 'place-9',
      coordinates: [-74.01, 40.71],
    });

    expect(session.getState().selection).toMatchObject({
      id: 'place-9',
      kind: 'place',
      coordinates: [-74.01, 40.71],
      properties: { name: 'Harbor' },
    });
    expect(persist.selections.get('selection-map')?.id).toBe('place-9');

    await session.dispatch({ type: 'selection.hover', id: 'place-9' });
    await session.dispatch({ type: 'selection.clear' });
    expect(session.getState().selection).toBeNull();
    expect(session.getState().hoverId).toBeNull();
    expect(persist.selections.get('selection-map')).toBeNull();
    session.dispose();
  });

  it('restores a persisted selection', async () => {
    const persist = createMemoryMapPersistPort({
      selections: {
        'selection-map': { id: 'saved-1', kind: 'custom' },
      },
    });
    const session = createMapSession({ document: document(), ports: { persist } });
    await session.dispatch({ type: 'selection.restore' });
    expect(session.getState().selection).toEqual({
      id: 'saved-1',
      kind: 'custom',
      coordinates: undefined,
      properties: undefined,
    });
    session.dispose();
  });
});
