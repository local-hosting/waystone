import { describe, expect, it } from 'vitest';
import { buildGlobeRootManifest } from '../../../src/export/globe-namespace.js';

describe('buildGlobeRootManifest', () => {
  it('lists h3 cells at the root when includeH3 is enabled', () => {
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: true,
    });

    expect(manifest.children?.some((child) => child.id === 'cell' && child.url === '/cell')).toBe(
      true
    );
  });

  it('omits h3 cells from root children when includeH3 is disabled', () => {
    const manifest = buildGlobeRootManifest([], new Date().toISOString(), [], {
      includeUs: true,
      includeH3: false,
    });

    expect(manifest.children?.some((child) => child.id === 'cell')).toBe(false);
    expect(manifest.children?.some((child) => child.id === 'us')).toBe(true);
  });
});
