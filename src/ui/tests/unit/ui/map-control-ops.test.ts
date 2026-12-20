import { describe, it, expect } from 'vitest';
import {
  addControlToMapInstance,
  controlIsCompatibleWithMap,
  mapControlSurfaceReady,
  mapHasControl,
  mapSupportsAddControl,
  removeControlFromMap,
} from '../../../components/map-control-ops';

/** Mimics MapLibre: unbound removeControl/addControl throw on this._controls. */
function createStrictMap() {
  return {
    _controls: [] as unknown[],
    removeControl(this: { _controls: unknown[] }, control: unknown) {
      if (this === undefined || this === null || !Array.isArray(this._controls)) {
        throw new TypeError("Cannot read properties of undefined (reading '_controls')");
      }
      this._controls = this._controls.filter((c) => c !== control);
    },
    addControl(this: { _controls: unknown[] }, control: unknown, _position: string) {
      if (this === undefined || this === null || !Array.isArray(this._controls)) {
        throw new TypeError("Cannot read properties of undefined (reading '_controls')");
      }
      this._controls.push(control);
    },
    hasControl(this: { _controls: unknown[] }, control: unknown) {
      return this._controls.includes(control);
    },
  };
}

describe('map-control-ops', () => {
  it('mounts MapLibre controls from the canvas while the style is still settling', () => {
    const map = {
      isStyleLoaded: () => false,
      getCanvas: () => ({}),
    };
    expect(mapControlSurfaceReady(map)).toBe(true);
  });

  it('waits for a MapTiler transform when the style is not loaded', () => {
    const map: {
      isStyleLoaded: () => boolean;
      transform: { getProjection: () => object } | null;
      getCanvas: () => object;
    } = {
      isStyleLoaded: () => false,
      transform: null,
      getCanvas: () => ({}),
    };
    expect(mapControlSurfaceReady(map)).toBe(false);
    map.transform = { getProjection: () => ({}) };
    expect(mapControlSurfaceReady(map)).toBe(true);
  });

  it('mapSupportsAddControl detects addControl', () => {
    expect(mapSupportsAddControl(createStrictMap())).toBe(true);
    expect(mapSupportsAddControl({})).toBe(false);
  });

  it('removeControlFromMap binds this to the map (avoids _controls TypeError)', () => {
    const map = createStrictMap();
    const control = { id: 'nav' };
    map._controls.push(control);

    expect(() => removeControlFromMap(map, control)).not.toThrow();
    expect(map._controls).toEqual([]);
  });

  it('addControlToMapInstance binds this to the map', () => {
    const map = createStrictMap();
    const control = { id: 'nav' };

    expect(() => addControlToMapInstance(map, control, 'top-right')).not.toThrow();
    expect(map._controls).toEqual([control]);
  });

  it('does not add a corner control that is already on the map', () => {
    const map = createStrictMap();
    const control = {
      id: 'nav',
      onAdd() {
        return { id: 'nav-el' };
      },
    };

    addControlToMapInstance(map, control, 'top-right');
    addControlToMapInstance(map, control, 'top-left');

    expect(mapHasControl(map, control)).toBe(true);
    expect(map._controls).toEqual([control]);
  });

  it('treats _controls membership as already mounted when hasControl is missing', () => {
    const control = { id: 'layers' };
    const map = {
      _controls: [control],
      addControl(this: { _controls: unknown[] }, next: unknown) {
        this._controls.push(next);
      },
    };

    addControlToMapInstance(map, control, 'bottom-left');

    expect(map._controls).toEqual([control]);
  });

  it('rejects MapLibre navigation controls on Mapbox-style maps', () => {
    class MapLibreNavigationControl {
      _rotateCompassArrow() {}
    }
    const prev = (window as unknown as { maplibregl?: unknown }).maplibregl;
    (window as unknown as { maplibregl: { NavigationControl: typeof MapLibreNavigationControl } }).maplibregl =
      { NavigationControl: MapLibreNavigationControl };
    try {
      const map = { addControl: () => undefined };
      const control = new MapLibreNavigationControl();

      expect(controlIsCompatibleWithMap(map, control)).toBe(false);
    } finally {
      if (prev === undefined) {
        delete (window as unknown as { maplibregl?: unknown }).maplibregl;
      } else {
        (window as unknown as { maplibregl: unknown }).maplibregl = prev;
      }
    }
  });

  it('accepts Mapbox navigation controls even though they share _rotateCompassArrow', () => {
    class MapboxNavigationControl {
      _rotateCompassArrow() {}
    }
    const map = { addControl: () => undefined };
    const control = new MapboxNavigationControl();

    expect(controlIsCompatibleWithMap(map, control)).toBe(true);
  });

  it('unbound removeControl reproduces the NavigationControl crash', () => {
    const map = createStrictMap();
    const control = { id: 'nav' };
    map._controls.push(control);
    const unbound = map.removeControl;

    expect(() => unbound(control)).toThrow(
      /Cannot read properties of undefined \(reading '_controls'\)/
    );
  });
});
