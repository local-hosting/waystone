import { describe, expect, it } from 'vitest';
import { resolveMapLibreWorkerUrl } from '../../../providers/maplibre-gl-runtime';

describe('resolveMapLibreWorkerUrl', () => {
  it('serves the worker from the app asset path under a GitHub Pages base', () => {
    const url = resolveMapLibreWorkerUrl({
      moduleUrl: 'https://local-hosting.github.io/waystone/assets/maplibre-style-provider.js',
      baseUrl: '/waystone/',
    });
    expect(url).toBe('https://local-hosting.github.io/waystone/assets/maplibre-gl-worker.mjs');
    expect(url).not.toContain('/node_modules/');
  });

  it('keeps the worker beside the Waystone runtime when the library is not bundled', () => {
    const url = resolveMapLibreWorkerUrl({
      moduleUrl: 'https://app.example/dist/esm/providers/maplibre-gl-runtime.js',
    });
    expect(url).toBe('https://app.example/dist/esm/providers/maplibre-gl-worker.mjs');
    expect(url).not.toContain('/node_modules/');
  });
});
