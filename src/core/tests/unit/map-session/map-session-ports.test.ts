import { describe, expect, it } from 'vitest';
import type { MapDocument } from '../../../utils/map-runtime';
import { createMapSession } from '../../../utils/map-session';
import { createHashMapUrlPort } from '../../../utils/map-session/ports/map-url-port';
import {
  createMemoryMapPersistPort,
  createMemoryMapUrlPort,
} from '../../../utils/map-session/ports/memory-map-ports';

describe('map session ports', () => {
  it('round-trips camera and selection through the memory persist port', async () => {
    const persist = createMemoryMapPersistPort();
    await persist.saveCamera('map-a', {
      center: [-1, 2],
      zoom: 3,
      pitch: 0,
      bearing: 0,
    });
    await persist.saveSelection('map-a', { id: 'item-1', kind: 'place' });
    expect(await persist.loadCamera('map-a')).toMatchObject({ center: [-1, 2], zoom: 3 });
    expect(await persist.loadSelection('map-a')).toMatchObject({ id: 'item-1' });
  });

  it('reads and writes camera through the memory URL port', () => {
    const url = createMemoryMapUrlPort();
    expect(url.readCamera()).toBeNull();
    url.writeCamera({ center: [-74, 40], zoom: 10, pitch: 0, bearing: 0 });
    expect(url.readCamera()?.center).toEqual([-74, 40]);
  });

  it('reads and writes camera hashes', () => {
    const location = { hash: '#map=11/40.7/-74/0/0' };
    const url = createHashMapUrlPort(location);
    expect(url.readCamera()).toMatchObject({
      center: [-74, 40.7],
      zoom: 11,
      pitch: 0,
      bearing: 0,
    });
    url.writeCamera({ center: [-73, 41], zoom: 9, pitch: 2, bearing: 3 });
    expect(location.hash).toBe('#map=9/41/-73/2/3');
  });

  it('updates layers and theme through session intents', async () => {
    const document: MapDocument = {
      id: 'layer-map',
      camera: { center: [0, 0], zoom: 2, pitch: 0, bearing: 0 },
      layers: {},
      sources: {},
    };
    const session = createMapSession({ document });
    await session.dispatch({
      type: 'layer.upsert',
      layer: { id: 'places', visible: true },
    });
    await session.dispatch({ type: 'layer.setVisibility', id: 'places', visible: false });
    await session.dispatch({ type: 'theme.set', theme: 'dark' });
    expect(session.getState().layers.places?.visible).toBe(false);
    expect(session.getState().theme).toBe('dark');
    session.dispose();
  });
});
