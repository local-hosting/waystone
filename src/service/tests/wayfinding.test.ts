import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeatureCollection } from 'geojson';
import { registerCapabilityRouter, _resetRegistries } from '../src/services/registry';
import { Service } from '../src/services/service';
import type {
  DirectionsOptions,
  IsochroneOptions,
  ServiceCapability,
  ServiceConfig,
} from '../src/services/types';

const readiness = vi.hoisted(() => ({
  directions: vi.fn(async () => undefined),
  isochrone: vi.fn(async () => undefined),
}));

vi.mock('../src/builtins', () => ({
  ensureDirectionsRouterReady: readiness.directions,
  ensureIsochroneRouterReady: readiness.isochrone,
}));

import {
  fetchWayfindingIsochrone,
  fetchWayfindingRoute,
  validateWayfindingRequest,
  WayfindingCapabilityError,
} from '../src/wayfinding';

const geometry: FeatureCollection = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: [[-74, 40], [-73, 41]] },
    properties: {},
  }],
};

class WayfindingService extends Service {
  readonly directionsCall = vi.fn(async (_options: DirectionsOptions): Promise<unknown> => geometry);
  readonly isochroneCall = vi.fn(async (_options: IsochroneOptions): Promise<unknown> => geometry);

  getName(): string {
    return 'composite:test';
  }

  async initialize(_config: ServiceConfig): Promise<void> {}

  getCapabilities(): ServiceCapability[] {
    return ['directions', 'isochrone'];
  }

  override directions(options: DirectionsOptions): Promise<unknown> {
    return this.directionsCall(options);
  }

  override fetchIsochrone(options: IsochroneOptions): Promise<unknown> {
    return this.isochroneCall(options);
  }
}

describe('wayfinding contracts', () => {
  let service: WayfindingService;

  beforeEach(() => {
    _resetRegistries();
    readiness.directions.mockClear();
    readiness.isochrone.mockClear();
    service = new WayfindingService();
    registerCapabilityRouter('directions', service);
    registerCapabilityRouter('isochrone', service);
  });

  it('accepts valid provider-neutral waypoints', () => {
    expect(() => validateWayfindingRequest({
      waypoints: [[-85.5, 37.5], [-71.1, 42.3]],
      mode: 'driving',
    })).not.toThrow();
  });

  it('rejects insufficient or out-of-bounds waypoints', () => {
    expect(() => validateWayfindingRequest({
      waypoints: [[-85.5, 37.5]],
      mode: 'walking',
    })).toThrow(WayfindingCapabilityError);
    expect(() => validateWayfindingRequest({
      waypoints: [[-181, 37.5], [-71.1, 42.3]],
      mode: 'cycling',
    })).toThrow(WayfindingCapabilityError);
  });

  it('routes directions through the shared directions capability', async () => {
    await expect(fetchWayfindingRoute({
      waypoints: [[-74, 40], [-73, 41]],
      mode: 'walking',
      alternatives: true,
    })).resolves.toMatchObject({
      geometry,
      provider: 'composite:test',
    });
    expect(service.directionsCall).toHaveBeenCalledWith({
      waypoints: [[-74, 40], [-73, 41]],
      mode: 'walking',
      alternatives: true,
    });
    expect(readiness.directions).toHaveBeenCalledOnce();
  });

  it('routes isochrone requests using longitude-latitude origin order', async () => {
    await expect(fetchWayfindingIsochrone({
      origin: [-74, 40],
      timeMinutes: [15, 30],
      mode: 'cycling',
      render: 'polygon',
    })).resolves.toMatchObject({
      geometry,
      timeMinutes: [15, 30],
      provider: 'composite:test',
    });
    expect(service.isochroneCall).toHaveBeenCalledWith({
      lat: 40,
      lng: -74,
      minutes: [15, 30],
      mode: 'cycling',
    });
  });
});
