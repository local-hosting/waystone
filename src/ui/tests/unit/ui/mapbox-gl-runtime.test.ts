import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { resolveMapboxGlRuntime } from '../../../providers/mapbox-gl-runtime';

const runtimeSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../providers/mapbox-gl-runtime.ts'),
  'utf8',
);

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

  it('does not point the Mapbox worker at a host app asset path', () => {
    expect(runtimeSource).not.toMatch(/assets\/(?:mapbox-gl|\$\{WORKER_DIR\})/);
  });
});
