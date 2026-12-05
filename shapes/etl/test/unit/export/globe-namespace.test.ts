import { describe, expect, it } from 'vitest';
import { buildGlobeRootManifest } from '../../../core/publish/globe-namespace.js';

describe('buildGlobeRootManifest', () => {
  it('uses the shapes CDN package id', () => {
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
    });
    expect(manifest.packageId).toBe('shapes');
  });

  it('lists h3 cells at the root when includeH3 is enabled', () => {
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: true,
    });

    expect(manifest.children?.some((child) => child.id === 'h3' && child.url === '/h3')).toBe(
      true
    );
  });

  it('omits h3 cells from root children when includeH3 is disabled', () => {
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: false,
    });

    expect(manifest.children?.some((child) => child.id === 'h3')).toBe(false);
    expect(manifest.children?.some((child) => child.id === 'country')).toBe(true);
  });
});
