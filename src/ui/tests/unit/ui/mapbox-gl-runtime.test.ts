import { describe, expect, it } from 'vitest';
import { resolveMapboxGlRuntime, resolveMapboxWorkerUrl } from '../../../providers/mapbox-gl-runtime';

describe('resolveMapboxGlRuntime', () => {
  const FakeMap = class Map {};

  it('uses default export when it exposes Map', () => {
    const runtime = resolveMapboxGlRuntime({ default: { Map: FakeMap } });
    expect(runtime.Map).toBe(FakeMap);
  });

  it('uses namespace import when Map is a named export', () => {
    const runtime = resolveMapboxGlRuntime({ Map: FakeMap, Marker: class Marker {} });
    expect(runtime.Map).toBe(FakeMap);
  });

  it('throws when no Map constructor is found', () => {
    expect(() => resolveMapboxGlRuntime({ default: {} })).toThrow(/Map constructor/);
  });
});

describe('resolveMapboxWorkerUrl', () => {
  it('uses a host worker URL when the app bundles Mapbox', () => {
    const url = resolveMapboxWorkerUrl({
      moduleUrl: 'https://app.example/map.js',
      workerUrl: 'https://app.example/@/esm/worker.js',
    });
    expect(url).toBe('https://app.example/@/esm/worker.js');
  });

  it('serves the worker from the app asset path under a GitHub Pages base', () => {
    const url = resolveMapboxWorkerUrl({
      moduleUrl: 'https://local-hosting.github.io/waystone/assets/mapbox-provider.js',
      baseUrl: '/waystone/',
    });
    expect(url).toBe('https://local-hosting.github.io/waystone/assets/mapbox-gl/worker.js');
    expect(url).not.toContain('/node_modules/');
  });

  it('keeps the worker beside the Waystone runtime when the library is not bundled', () => {
    const url = resolveMapboxWorkerUrl({
      moduleUrl: 'https://app.example/dist/esm/providers/mapbox-gl-runtime.js',
    });
    expect(url).toBe('https://app.example/dist/esm/providers/mapbox-gl/worker.js');
    expect(url).not.toContain('/node_modules/');
  });
});