import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeatureCollection } from 'geojson';
import {
  clearIsochroneGeometryCache,
  createIsochronePrefetchController,
  fetchIsochroneGeometry,
} from '../../../utils/isochrone-prefetch';
import { _resetRegistries, registerService } from '@local-hosting/waystone/service/registry';
import {
  Service,
  type IsochroneOptions,
  type ServiceCapability,
  type ServiceConfig,
} from '@local-hosting/waystone/service/types';

const geometry: FeatureCollection = { type: 'FeatureCollection', features: [] };

class IsochroneService extends Service {
  readonly fetch = vi.fn(async (_options: IsochroneOptions): Promise<unknown> => geometry);

  getName(): string {
    return 'test-isochrone';
  }

  async initialize(_config: ServiceConfig): Promise<void> {}

  getCapabilities(): ServiceCapability[] {
    return ['isochrone'];
  }

  fetchIsochrone(options: IsochroneOptions): Promise<unknown> {
    return this.fetch(options);
  }
}

describe('Waystone isochrone prefetch', () => {
  let service: IsochroneService;

  beforeEach(() => {
    _resetRegistries();
    clearIsochroneGeometryCache();
    service = new IsochroneService();
    registerService(service.getName(), service);
  });

  afterEach(() => {
    _resetRegistries();
    vi.useRealTimers();
  });

  it('deduplicates concurrent and recently completed requests', async () => {
    const request = { lat: 40.712899, lng: -74.006011, time: 15, mode: 'driving' as const };
    const [first, concurrent] = await Promise.all([
      fetchIsochroneGeometry(request),
      fetchIsochroneGeometry(request),
    ]);

    expect(first).toBe(geometry);
    expect(concurrent).toBe(geometry);
    expect(await fetchIsochroneGeometry(request)).toBe(geometry);
    expect(service.fetch).toHaveBeenCalledTimes(1);
    expect(service.fetch).toHaveBeenCalledWith({
      lat: request.lat,
      lng: request.lng,
      minutes: [15],
      mode: 'driving',
    });
  });

  it('expires cached geometry and surfaces malformed provider responses', async () => {
    vi.useFakeTimers();
    const request = { lat: 40, lng: -74, time: 15, mode: 'walking' as const };
    await fetchIsochroneGeometry(request);
    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    await fetchIsochroneGeometry(request);
    expect(service.fetch).toHaveBeenCalledTimes(2);

    service.fetch.mockResolvedValueOnce({ type: 'Feature', features: [] });
    clearIsochroneGeometryCache();
    await expect(fetchIsochroneGeometry({ ...request, lng: -73 })).rejects.toThrow(
      'invalid GeoJSON'
    );
  });

  it('debounces hover requests and cancels pending work', async () => {
    vi.useFakeTimers();
    const errors = vi.fn();
    const controller = createIsochronePrefetchController({
      isEnabled: () => true,
      debounceMs: 200,
      getTravel: () => ({ time: 15, mode: 'driving' }),
      onError: errors,
    });

    controller.schedule(40, -74);
    controller.cancel();
    vi.advanceTimersByTime(201);
    expect(service.fetch).not.toHaveBeenCalled();

    controller.schedule(40, -74);
    await vi.advanceTimersByTimeAsync(200);
    await vi.waitFor(() => expect(service.fetch).toHaveBeenCalledTimes(1));
    expect(errors).not.toHaveBeenCalled();
    controller.dispose();
  });
});
