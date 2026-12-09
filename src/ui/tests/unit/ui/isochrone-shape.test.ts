import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeatureCollection } from 'geojson';
import {
  clearIsochroneElements,
  paintIsochroneElement,
  type IsochroneMapHost,
} from '../../../utils/isochrone-shape';
import type { IsochroneElement } from '../../../components/elements/isochrone/isochrone';

class TestIsochrone extends HTMLElement {
  setData = vi.fn();

  show(): void {
    this.setAttribute('visible', 'true');
  }
}

function createMapHost(): IsochroneMapHost {
  const host = document.createElement('div') as IsochroneMapHost;
  host.getOneIsochrone = (filter) =>
    Array.from(host.querySelectorAll('ws-isochrone')).find(
      (element) =>
        !filter.selection ||
        element.getAttribute('data-selection-overlay') === 'true',
    ) as IsochroneElement | undefined;
  host.removeIsochrones = (filter) => {
    if (filter?.selection) {
      host.querySelectorAll('ws-isochrone[data-selection-overlay="true"]').forEach((el) => el.remove());
    } else {
      host.querySelectorAll('ws-isochrone').forEach((el) => el.remove());
    }
  };
  return host;
}

describe('Waystone isochrone shape utilities', () => {
  beforeEach(() => {
    if (!customElements.get('ws-isochrone')) {
      customElements.define('ws-isochrone', TestIsochrone);
    }
  });

  it('parses parameters, mounts the element, and applies consumer attributes', async () => {
    const host = createMapHost();
    const element = await paintIsochroneElement(
      host,
      {
        lat: 40.7,
        lng: -74,
        sourceId: 'selection-isochrone',
      },
      {
        attributes: { 'data-selection-overlay': 'true' },
      },
    );

    expect(element.getAttribute('render')).toBe('polygon');
    expect(element.getAttribute('source-id')).toBe('selection-isochrone');
    expect(element.getAttribute('data-selection-overlay')).toBe('true');
    expect(host.querySelectorAll('ws-isochrone')).toHaveLength(1);
  });

  it('reuses the requested element and passes through precomputed data', async () => {
    const host = createMapHost();
    const filter = { selection: true };
    const data: FeatureCollection = { type: 'FeatureCollection', features: [] };
    const options = { reuseFilter: filter, attributes: { 'data-selection-overlay': 'true' } };
    const first = await paintIsochroneElement(
      host,
      {
        lat: 1,
        lng: 2,
        sourceId: 'selection-isochrone',
      },
      options,
    );

    const next = await paintIsochroneElement(
      host,
      {
        lat: 3,
        lng: 4,
        sourceId: 'selection-isochrone',
        data,
      },
      options,
    );

    expect(next).toBe(first);
    expect(next.getAttribute('lat')).toBe('3');
    expect((next as TestIsochrone).setData).toHaveBeenCalledWith(data);
    expect(host.querySelectorAll('ws-isochrone')).toHaveLength(1);
  });

  it('delegates clearing to the map host', () => {
    const host = createMapHost();
    const removeIsochrones = vi.fn();
    host.removeIsochrones = removeIsochrones;

    clearIsochroneElements(host, { selection: true });

    expect(removeIsochrones).toHaveBeenCalledWith({ selection: true });
  });
});
