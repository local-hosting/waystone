import { describe, expect, it } from 'vitest';
import { selectMapLibreWorkerUrl } from '../../../providers/maplibre-gl-runtime';

describe('selectMapLibreWorkerUrl', () => {
  it('leaves the default when the sibling worker is already served', async () => {
    const url = await selectMapLibreWorkerUrl({
      moduleUrl: 'https://app.example/assets/maplibre-gl.mjs',
      pageUrl: 'https://app.example/',
      probe: async (candidate) => candidate.endsWith('/assets/maplibre-gl-worker.mjs'),
    });
    expect(url).toBeNull();
  });

  it('uses the package worker without requesting a sibling of the bundle', async () => {
    const probed: string[] = [];
    const url = await selectMapLibreWorkerUrl({
      moduleUrl: 'https://app.example/assets/maps.js',
      pageUrl: 'https://app.example/index.html',
      probe: async (candidate) => {
        probed.push(candidate);
        return candidate.includes('/node_modules/maplibre-gl/dist/');
      },
    });
    expect(probed).toEqual([
      'https://app.example/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs',
    ]);
    expect(url).toBe(probed[0]);
  });

  it('does nothing when neither worker URL can be fetched', async () => {
    const url = await selectMapLibreWorkerUrl({
      moduleUrl: 'https://app.example/assets/maps.js',
      pageUrl: 'https://app.example/',
      probe: async () => false,
    });
    expect(url).toBeNull();
  });
});
