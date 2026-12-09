import { describe, expect, it } from 'vitest';
import { resolveMapProvider } from '../../../bootstrap/ensure-map-ready';

describe('resolveMapProvider', () => {
  it('keeps the preferred provider when its credentials are available', () => {
    expect(
      resolveMapProvider({
        preferredProvider: 'mapbox',
        mapboxAccessToken: 'pk.test',
        maptilerApiKey: 'mt.test',
      }),
    ).toBe('mapbox');
    expect(
      resolveMapProvider({
        preferredProvider: 'maptiler',
        mapboxAccessToken: 'pk.test',
        maptilerApiKey: 'mt.test',
      }),
    ).toBe('maptiler');
  });

  it('uses the other credentialed provider before a credentialless fallback', () => {
    expect(
      resolveMapProvider({
        preferredProvider: 'mapbox',
        maptilerApiKey: 'mt.test',
        allowCredentiallessFallback: true,
      }),
    ).toBe('maptiler');
  });

  it('uses OpenFreeMap only when credentialless fallback is allowed', () => {
    expect(
      resolveMapProvider({
        preferredProvider: 'mapbox',
        allowCredentiallessFallback: true,
      }),
    ).toBe('open-maps');
    expect(
      resolveMapProvider({
        preferredProvider: 'mapbox',
      }),
    ).toBe('mapbox');
  });

  it('preserves an explicitly selected credentialless provider', () => {
    expect(
      resolveMapProvider({
        preferredProvider: 'open-maps',
        mapboxAccessToken: 'pk.test',
      }),
    ).toBe('open-maps');
  });
});
