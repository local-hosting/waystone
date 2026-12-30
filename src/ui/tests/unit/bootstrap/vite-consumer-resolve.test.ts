import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  waystoneConsumerViteResolveAliases,
  waystoneMapLibreWorkerPlugin,
  waystoneMapboxWorkerPlugin,
} from '../../../bootstrap/vite-consumer-resolve';

const waystoneRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../../..');

describe('waystoneConsumerViteResolveAliases', () => {
  it('points maplibre imports at the dev bundle with a default export under waystone', () => {
    // maplibre only — mapbox/maptiler covered when nested deps are installed
    const aliases = waystoneConsumerViteResolveAliases(waystoneRoot);
    const maplibreJs = aliases.find(
      (a) => a.find instanceof RegExp && a.find.source === '^maplibre-gl$'
    );
    const maplibreCss = aliases.find(
      (a) => a.find instanceof RegExp && a.find.source === '^maplibre-gl\\/dist\\/maplibre-gl\\.css$'
    );
    expect(maplibreJs).toBeDefined();
    expect(maplibreJs?.replacement).toMatch(/maplibre-gl(?:-dev)?\.mjs$|maplibre-gl-dev\.js$/);
    expect(maplibreCss).toBeDefined();
    expect(maplibreCss?.replacement).toMatch(/maplibre-gl\.css$/);
    expect(existsSync(maplibreJs!.replacement)).toBe(true);
    expect(existsSync(maplibreCss!.replacement)).toBe(true);
  });
});

describe('waystoneMapLibreWorkerPlugin', () => {
  it('emits MapLibre worker assets without a node_modules web path', () => {
    const plugin = waystoneMapLibreWorkerPlugin(waystoneRoot);
    const emitted: Array<{ fileName?: string }> = [];
    plugin.generateBundle?.call(
      {
        emitFile(asset: { fileName?: string }) {
          emitted.push(asset);
          return 'id';
        },
      } as never,
      {} as never,
      {} as never,
      false,
    );
    expect(emitted.map((asset) => asset.fileName).sort()).toEqual([
      'assets/maplibre-gl-shared.mjs',
      'assets/maplibre-gl-worker.mjs',
    ]);
    expect(emitted.every((asset) => !String(asset.fileName).includes('node_modules'))).toBe(true);
  });
});

describe('waystoneMapboxWorkerPlugin', () => {
  it('emits Mapbox worker assets without a node_modules web path', () => {
    const plugin = waystoneMapboxWorkerPlugin(waystoneRoot);
    const emitted: Array<{ fileName?: string }> = [];
    plugin.generateBundle?.call(
      {
        emitFile(asset: { fileName?: string }) {
          emitted.push(asset);
          return 'id';
        },
      } as never,
      {} as never,
      {} as never,
      false,
    );
    const names = emitted.map((asset) => asset.fileName).sort();
    expect(names).toContain('assets/mapbox-gl/worker.js');
    expect(names).toContain('assets/mapbox-gl/shared.js');
    expect(names.every((name) => String(name).startsWith('assets/mapbox-gl/'))).toBe(true);
    expect(names.every((name) => !String(name).includes('node_modules'))).toBe(true);
  });
});
