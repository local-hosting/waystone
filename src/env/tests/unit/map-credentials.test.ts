import { describe, expect, it } from 'vitest';
import {
  resolveMapApiKeyFromEnv,
  resolveMapProviderIdFromEnv,
  resolveMapRefererFromEnv,
  resolveMapboxKeyFromEnv,
  resolveProtomapsKeyFromEnv,
  resolveMaptilerKeyFromEnv,
  resolveStadiaKeyFromEnv,
  resolveHereKeyFromEnv,
  resolveEsriKeyFromEnv,
  resolveTomTomKeyFromEnv,
  resolveAzureMapsKeyFromEnv,
} from '../../src/map-credentials';

describe('map-credentials', () => {
  it('resolves maptiler and mapbox keys from env', () => {
    expect(resolveMaptilerKeyFromEnv({ MAPTILER_KEY: 'mt-key' })).toBe('mt-key');
    expect(resolveMapboxKeyFromEnv({ MAPBOX_TOKEN: 'mb-key' })).toBe('mb-key');
    expect(resolveProtomapsKeyFromEnv({ PROTOMAPS_KEY: 'pm-key' })).toBe('pm-key');
    expect(resolveProtomapsKeyFromEnv({ WAYSTONE_PROTOMAPS_KEY: 'pm-alias' })).toBe('pm-alias');
    expect(resolveStadiaKeyFromEnv({ STADIA_API_KEY: 'stadia-key' })).toBe('stadia-key');
    expect(resolveHereKeyFromEnv({ HERE_API_KEY: 'here-key' })).toBe('here-key');
    expect(resolveEsriKeyFromEnv({ ESRI_API_KEY: 'esri-key' })).toBe('esri-key');
    expect(resolveTomTomKeyFromEnv({ TOMTOM_API_KEY: 'tomtom-key' })).toBe('tomtom-key');
    expect(resolveAzureMapsKeyFromEnv({ AZURE_MAPS_KEY: 'azure-key' })).toBe('azure-key');
  });

  it('chooses provider from hint and env keys', () => {
    expect(resolveMapProviderIdFromEnv({}, { providerHint: 'mapbox' })).toBe('mapbox');
    expect(resolveMapProviderIdFromEnv({ MAPTILER_KEY: 'mt' })).toBe('maptiler');
    expect(resolveMapProviderIdFromEnv({ MAPBOX_TOKEN: 'mb' })).toBe('mapbox');
    expect(resolveMapProviderIdFromEnv({ PROTOMAPS_KEY: 'pm' })).toBe('protomaps');
    expect(resolveMapProviderIdFromEnv({ WAYSTONE_MAP_PROVIDER: 'protomaps' })).toBe('protomaps');
    expect(
      resolveMapProviderIdFromEnv({ MAPTILER_KEY: 'mt', PROTOMAPS_KEY: 'pm' })
    ).toBe('maptiler');
    expect(resolveMapProviderIdFromEnv({}, { providerHint: 'carto' })).toBe('carto');
    expect(resolveMapProviderIdFromEnv({}, { providerHint: 'overture' })).toBe('overture');
    expect(resolveMapApiKeyFromEnv({}, 'overture')).toBe('');
    expect(resolveMapProviderIdFromEnv({}, { providerHint: 'here' })).toBe('here');
  });

  it('throws for unknown provider values', () => {
    expect(() => resolveMapProviderIdFromEnv({ WAYSTONE_MAP_PROVIDER: 'unknown' })).toThrow(
      'Unknown map provider'
    );
  });

  it('resolves api keys per provider with generic fallback', () => {
    const env = { WAYSTONE_MAP_API_KEY: 'generic-key' };
    expect(resolveMapApiKeyFromEnv(env, 'maptiler')).toBe('generic-key');
    expect(resolveMapApiKeyFromEnv({ MAPBOX_TOKEN: 'mb' }, 'mapbox')).toBe('mb');
    expect(resolveMapApiKeyFromEnv({ PROTOMAPS_KEY: 'pm' }, 'protomaps')).toBe('pm');
    expect(resolveMapApiKeyFromEnv(env, 'protomaps')).toBe('generic-key');
  });

  it('resolves referer from env or map host base url', () => {
    expect(resolveMapRefererFromEnv({ WAYSTONE_MAP_REFERER: 'https://app.example.com' })).toBe(
      'https://app.example.com'
    );
    expect(resolveMapRefererFromEnv({}, 'https://maps.example.com/')).toBe('https://maps.example.com/');
  });
});
