import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAP_HOST_URL,
  resolveFoursquareApiKey,
  resolveGeocodingApiKey,
  resolveGooglePlacesApiKey,
  resolveMapHostBaseUrlFromEnv,
  resolveOverturePlacesApiKey,
  resolveOverturePlacesUrl,
  resolveRoutingAccessToken,
} from '../../src/service-keys';

describe('service-keys', () => {
  it('resolves geocoding and routing keys from env aliases', () => {
    const env = {
      WAYSTONE_MAPTILER_KEY: 'maptiler-key',
      MAPBOX_TOKEN: 'mapbox-token',
    };
    expect(resolveGeocodingApiKey(env)).toBe('maptiler-key');
    expect(resolveRoutingAccessToken(env)).toBe('mapbox-token');
  });

  it('resolves provider-specific keys', () => {
    const env = {
      GOOGLE_PLACES_API_KEY: 'google-key',
      FOURSQUARE_API_KEY: 'fsq-key',
    };
    expect(resolveGooglePlacesApiKey(env)).toBe('google-key');
    expect(resolveFoursquareApiKey(env)).toBe('fsq-key');
  });

  it('resolves overture places endpoint and optional key', () => {
    const env = {
      WAYSTONE_OVERTURE_PLACES_URL: '/api/overture/places',
      OVERTURE_PLACES_API_KEY: 'overture-key',
    };
    expect(resolveOverturePlacesUrl(env)).toBe('/api/overture/places');
    expect(resolveOverturePlacesApiKey(env)).toBe('overture-key');
    expect(resolveOverturePlacesUrl({})).toBeUndefined();
  });

  it('falls back to default map host url and strips trailing slash', () => {
    expect(resolveMapHostBaseUrlFromEnv({})).toBe(DEFAULT_MAP_HOST_URL);
    expect(resolveMapHostBaseUrlFromEnv({ WAYSTONE_MAP_HOST_URL: 'https://maps.example.com/' })).toBe(
      'https://maps.example.com'
    );
  });
});
