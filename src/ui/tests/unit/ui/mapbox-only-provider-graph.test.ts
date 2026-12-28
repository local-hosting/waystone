import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const uiSrc = resolve(import.meta.dirname, '../../../');

const FORBIDDEN_MAPBOX_FILES = [
  'providers/lazy-ui-provider.ts',
  'providers/maptiler-provider.ts',
  'providers/maplibre-style-provider.ts',
  'providers/protomaps-provider.ts',
  'providers/maplibre-gl-runtime.ts',
  'providers/ensure-map-provider.ts',
  'utils/maplibre-gl-css.ts',
  'utils/map-provider-css.ts',
];

const FORBIDDEN_MAPBOX_SPECS = [
  '@maptiler/sdk',
  '@maptiler/sdk/dist/maptiler-sdk.css',
  'maplibre-gl',
  'maplibre-gl/dist/maplibre-gl.css',
  '@protomaps/basemaps',
];

function read(rel: string): string {
  return readFileSync(resolve(uiSrc, rel), 'utf8');
}

function stripTypeOnlyImports(source: string): string {
  return source
    .replace(/import\s+type\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, '')
    .replace(/export\s+type\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, '')
    .replace(
      /(?:import|export)\s+\{([^}]+)\}\s+from\s+['"][^'"]+['"];?/g,
      (full, names: string) => {
        const parts = names.split(',').map((part) => part.trim()).filter(Boolean);
        return parts.length > 0 && parts.every((part) => part.startsWith('type ')) ? '' : full;
      },
    );
}

function importSpecs(source: string): string[] {
  const runtime = stripTypeOnlyImports(source);
  return [
    ...runtime.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g),
    ...runtime.matchAll(/import\(['"]([^'"]+)['"]\)/g),
  ].map((match) => match[1]);
}

function collectLocalImports(entryRel: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entryRel];

  while (queue.length > 0) {
    const rel = queue.pop();
    if (!rel || seen.has(rel)) continue;
    seen.add(rel);
    const source = read(rel);
    const specs = importSpecs(source);

    for (const spec of specs) {
      const next = resolveImport(rel, spec);
      if (next && !seen.has(next)) queue.push(next);
    }
  }

  return seen;
}

function resolveImport(fromRel: string, spec: string): string | null {
  if (spec.startsWith('.')) {
    return resolveExisting(resolve(uiSrc, dirname(fromRel), spec));
  }
  const uiPrefix = '@local-hosting/waystone/ui/';
  if (spec.startsWith(uiPrefix)) {
    return resolveExisting(resolve(uiSrc, spec.slice(uiPrefix.length)));
  }
  return null;
}

function resolveExisting(base: string): string | null {
  const candidates = [`${base}.ts`, `${base}.js`, resolve(base, 'index.ts'), base];
  for (const candidate of candidates) {
    try {
      readFileSync(candidate);
      if (candidate.startsWith(uiSrc)) return candidate.slice(uiSrc.length + 1);
    } catch {
      // try next candidate
    }
  }
  return null;
}

describe('Mapbox-only map entry', () => {
  it('registers the Mapbox loader before defining ws-map', () => {
    const source = read('components/elements/map/map-mapbox.ts');
    const registerAt = source.indexOf('register-mapbox-map-provider');
    const factoryAt = source.indexOf('map-static-factory');
    expect(registerAt).toBeGreaterThan(-1);
    expect(factoryAt).toBeGreaterThan(registerAt);
    expect(source).toMatch(/import \{ MapElement \} from '\.\/map-static-factory'/);
    expect(source).not.toMatch(/export \{ MapElement \} from '\.\/map-static-factory'/);
  });

  it('keeps MapTiler, MapLibre, and Protomaps out of the Mapbox graph', () => {
    const graph = [...collectLocalImports('elements-lite/mapbox.ts')];
    for (const forbidden of FORBIDDEN_MAPBOX_FILES) {
      expect(graph, `Mapbox graph included ${forbidden}`).not.toContain(forbidden);
    }
    const specs = graph.flatMap((rel) => importSpecs(read(rel)));
    for (const forbidden of FORBIDDEN_MAPBOX_SPECS) {
      expect(specs, `Mapbox graph imported ${forbidden}`).not.toContain(forbidden);
    }
    expect(graph).toContain('providers/ensure-map-provider-mapbox.ts');
    expect(graph).toContain('providers/mapbox-provider.ts');
    expect(graph).toContain('utils/mapbox-gl-css.ts');
  });

  it('default map entry still registers the selected-provider loader', () => {
    const source = read('components/elements/map/map.ts');
    expect(source).toMatch(/register-default-map-provider/);
    expect(source).toMatch(/import \{ MapElement \} from '\.\/map-static-factory'/);
    expect(source).not.toMatch(/export \{ MapElement \} from '\.\/map-static-factory'/);
    expect(read('providers/ensure-map-provider.ts')).toMatch(/ensureMaptilerUIProviderRegistered/);
  });

  it('marks source map entries as side-effectful so bundlers keep provider registration', () => {
    const pkg = JSON.parse(readFileSync(resolve(uiSrc, 'package.json'), 'utf8')) as {
      sideEffects: string[];
    };
    expect(pkg.sideEffects).toEqual(expect.arrayContaining([
      './index.ts',
      './components/elements/**/*.ts',
      './elements-lite.ts',
      './elements-lite/**/*.ts',
      './dist/esm/components/elements/**/*.js',
      './dist/esm/elements-lite/**/*.js',
    ]));
  });
});
