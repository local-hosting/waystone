import { describe, expect, it } from 'vitest';
import {
  missingBasemapCredentialsMessage,
  resolveSlotEnsureOptions,
  slotHasBasemapCredentials,
} from '../../../components/elements/map-collection/resolve-slot-ensure-options';

describe('resolveSlotEnsureOptions', () => {
  it('explains which credential each basemap provider needs', () => {
    expect(missingBasemapCredentialsMessage('mapbox')).toBe('Mapbox access token required');
    expect(missingBasemapCredentialsMessage('maptiler')).toBe('MapTiler API key required');
    expect(missingBasemapCredentialsMessage(null)).toBe('Basemap credentials required');
  });

  it('preserves an explicit child provider and does not inject maptiler api-key on mapbox slots', () => {
    expect(
      resolveSlotEnsureOptions({
        existingProvider: 'mapbox',
        collectionApiKey: 'mt-key-from-collection',
        mapStyle: null,
        minZoom: 2,
        maxZoom: 18,
        mapboxConfig: { accessToken: 'pk.test' },
        maptilerConfig: { apiKey: 'mt-key' },
      }),
    ).toEqual({
      provider: 'mapbox',
      accessToken: 'pk.test',
      minZoom: 2,
      maxZoom: 18,
    });
  });

  it('defaults to mapbox when bootstrap configured mapbox and child has no provider', () => {
    expect(
      resolveSlotEnsureOptions({
        existingProvider: null,
        collectionApiKey: 'mt-key',
        mapStyle: 'streets',
        minZoom: null,
        maxZoom: null,
        mapboxConfig: { accessToken: 'pk.test' },
        maptilerConfig: { apiKey: 'mt-key' },
      }),
    ).toMatchObject({
      provider: 'mapbox',
      accessToken: 'pk.test',
      mapStyle: 'streets',
    });
  });

  it('prefers collection access-token over registry for mapbox slots', () => {
    expect(
      resolveSlotEnsureOptions({
        existingProvider: null,
        collectionProvider: 'mapbox',
        collectionAccessToken: 'pk.collection',
        collectionApiKey: null,
        mapStyle: null,
        minZoom: null,
        maxZoom: null,
        mapboxConfig: { accessToken: 'pk.registry' },
      }),
    ).toMatchObject({
      provider: 'mapbox',
      accessToken: 'pk.collection',
    });
  });

  it('slotHasBasemapCredentials is false until token is available', () => {
    expect(
      slotHasBasemapCredentials({
        slotProvider: 'mapbox',
        slotAccessToken: null,
        slotApiKey: null,
        collectionProvider: 'mapbox',
        collectionAccessToken: null,
        collectionApiKey: null,
        mapboxConfig: undefined,
      }),
    ).toBe(false);
    expect(
      slotHasBasemapCredentials({
        slotProvider: 'mapbox',
        slotAccessToken: null,
        slotApiKey: null,
        collectionProvider: 'mapbox',
        collectionAccessToken: 'pk.test',
        collectionApiKey: null,
      }),
    ).toBe(true);
  });

  it('allows the credentialless OSM provider to activate', () => {
    expect(
      slotHasBasemapCredentials({
        slotProvider: 'osm',
        slotAccessToken: null,
        slotApiKey: null,
        collectionProvider: 'osm',
        collectionAccessToken: null,
        collectionApiKey: null,
      }),
    ).toBe(true);
  });

  it('allows the credentialless OpenFreeMap provider to activate', () => {
    expect(
      slotHasBasemapCredentials({
        slotProvider: 'open-maps',
        slotAccessToken: null,
        slotApiKey: null,
        collectionProvider: 'open-maps',
        collectionAccessToken: null,
        collectionApiKey: null,
      }),
    ).toBe(true);
  });

  it('falls back to maptiler when only maptiler is configured', () => {
    expect(
      resolveSlotEnsureOptions({
        existingProvider: null,
        collectionApiKey: 'mt-fallback',
        mapStyle: null,
        minZoom: null,
        maxZoom: null,
        maptilerConfig: { apiKey: 'mt-key' },
      }),
    ).toMatchObject({
      provider: 'maptiler',
      apiKey: 'mt-fallback',
    });
  });
});