import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/map-provider-css', () => ({
  ensureMapboxGlCss: async () => undefined,
}));

import { MapboxUIProvider } from '../../../providers/mapbox-provider';

async function createProviderMap(): Promise<{ warnBefore: typeof console.warn }> {
  const provider = new MapboxUIProvider();
  (provider as unknown as { sdk: unknown }).sdk = {
    Map: class {
      once() {
        return this;
      }
    },
  };
  (provider as unknown as { config: unknown }).config = { accessToken: 'pk.test' };
  const warnBefore = console.warn;
  await provider.createMap(document.createElement('div'), { style: 'streets' });
  return { warnBefore };
}

describe('MapboxUIProvider console warning filter', () => {
  const originalWarn = console.warn;

  afterEach(() => {
    console.warn = originalWarn;
    vi.restoreAllMocks();
  });

  it('forwards warnings whose arguments cannot convert to a primitive', async () => {
    const forwarded: unknown[][] = [];
    console.warn = (...args: unknown[]) => {
      forwarded.push(args);
    };

    await createProviderMap();

    const opaque = Object.create(null) as Record<string, unknown>;
    expect(() => {
      console.warn('[Vue warn]: Unhandled error during execution of watcher callback', opaque);
    }).not.toThrow();
    expect(forwarded).toEqual([
      ['[Vue warn]: Unhandled error during execution of watcher callback', opaque],
    ]);
  });

  it('still suppresses the empty-container Mapbox warning', async () => {
    const forwarded: unknown[][] = [];
    console.warn = (...args: unknown[]) => {
      forwarded.push(args);
    };

    await createProviderMap();
    console.warn(
      "The map container element should be empty, otherwise the map's interactivity will be negatively impacted.",
    );
    expect(forwarded).toEqual([]);
  });
});
