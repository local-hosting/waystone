import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

/** Dual ESM/CJS build via tsup; declarations via tsc (tsup dts OOMs at ~290 entries). */

const waystoneRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..');

const ASSET_EXTENSIONS = ['.js', '.json', '.css', '.cjs'];

function hasAssetExtension(importPath) {
  return ASSET_EXTENSIONS.some((ext) => importPath.endsWith(ext));
}

/** Prefer a sibling `.js` file when both `name.js` and `name/` exist (e.g. elements-lite). */
function relativeEsmImportSuffix(fileDir, importPath) {
  const spec = importPath.endsWith('.ts') ? importPath.slice(0, -3) : importPath;
  // Emit lives in dist/esm, two levels below the source root, so imports that
  // leave src/ui (for example ../core) need two extra ".." segments.
  for (const attempt of [spec, `../../${spec}`]) {
    const siblingFile = join(fileDir, `${attempt}.js`);
    if (existsSync(siblingFile) && statSync(siblingFile).isFile()) {
      return `${attempt}.js`;
    }
    const tsFile = join(fileDir, `${attempt}.ts`);
    if (existsSync(tsFile) && statSync(tsFile).isFile()) {
      return `${attempt}.ts`;
    }
    const resolvedPath = join(fileDir, attempt);
    if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
      if (existsSync(join(resolvedPath, 'index.js'))) return `${attempt}/index.js`;
      if (existsSync(join(resolvedPath, 'index.ts'))) return `${attempt}/index.ts`;
    }
  }
  return `${spec}.js`;
}

/** @param {Set<string>} ignore relative paths under src/ */
function srcEntries(ignore = new Set()) {
  /** @param {string} dir @returns {string[]} */
  function walk(dir) {
    /** @type {string[]} */
    const entries = [];
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = relative(waystoneRoot, full).replace(/\\/g, '/');
      if (ignore.has(rel)) continue;
      if (
        ['vitest.config.ts', 'eslint.config.mjs', 'tsup.config.js'].includes(name)
      ) continue;
      if (statSync(full).isDirectory()) {
        entries.push(...walk(full));
      } else if (name.endsWith('.ts') && !name.endsWith('.d.ts')) {
        entries.push(rel);
      }
    }
    return entries;
  }
  const entries = [];
  for (const name of [
    'elements-lite.ts',
    'index.ts',
    'lazy-popup.ts',
    'lifecycle.ts',
    'map-facet-filters.ts',
    'map-display.ts',
    'runtime.ts',
    'shared-points.ts',
    'adapters',
    'bootstrap',
    'components',
    'config',
    'debug',
    'dev-proxy',
    'elements-lite',
    'geojson-loader',
    'icons',
    'map-session',
    'map-view-scope',
    'providers',
    'storage',
    'themes',
    'utils',
  ]) {
    const full = join(waystoneRoot, name);
    if (existsSync(full)) {
      entries.push(...(statSync(full).isDirectory() ? walk(full) : [name]));
    }
  }
  return entries;
}

const cjsIgnore = new Set(['src/utils/performance/worker-pool.ts']);

async function copyThemeCss() {
  const src = join(waystoneRoot, 'theme.css');
  const schemeSrc = join(waystoneRoot, 'themes/schemes.css');
  let css = await readFile(src, 'utf8');
  const schemeCss = await readFile(schemeSrc, 'utf8');
  css = css.replace("@import './themes/schemes.css';", schemeCss.trimEnd());
  for (const dest of [
    join(waystoneRoot, 'dist/ui/theme.css'),
    join(waystoneRoot, 'dist/esm/ui/theme.css'),
    join(waystoneRoot, 'dist/esm/theme.css'),
  ]) {
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, css);
    console.log(`[waystone build] copied theme.css → ${dest.replace(`${waystoneRoot}/`, '')}`);
  }
}

async function fixEsmImports(dir) {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      await fixEsmImports(fullPath);
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;

    let content = await readFile(fullPath, 'utf8');
    const fileDir = dirname(fullPath);

    content = content.replace(
      /from\s+['"](\.\.?\/[^'"]+)(?<!\.js)(?<!\/index)['"]/g,
      (match, importPath) => {
        if (hasAssetExtension(importPath)) return match;
        return `from '${relativeEsmImportSuffix(fileDir, importPath)}'`;
      }
    );

    content = content.replace(
      /import\s*\(\s*['"](\.\.?\/[^'"]+)\.ts['"]\s*\)/g,
      (_match, importPath) => `import('${relativeEsmImportSuffix(fileDir, importPath)}')`
    );

    content = content.replace(
      /import\s*\(\s*['"](\.\.?\/[^'"]+)(?<!\.js)(?<!\.json)(?<!\/index)['"]\s*\)/g,
      (match, importPath) => {
        if (hasAssetExtension(importPath)) return match;
        return `import('${relativeEsmImportSuffix(fileDir, importPath)}')`;
      }
    );

    await writeFile(fullPath, content, 'utf8');
  }
}

async function fixCjsRequires(dir) {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      await fixCjsRequires(fullPath);
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.cjs')) continue;

    let content = await readFile(fullPath, 'utf8');
    const fileDir = dirname(fullPath);

    content = content.replace(
      /require\(['"](\.\.?\/[^'"]+)\.js['"]\)/g,
      (_match, requirePath) => `require('${requirePath}.cjs')`
    );

    content = content.replace(
      /require\(['"](\.\.?\/[^'"]+)(?<!\.cjs)(?<!\.js)['"]\)/g,
      (match, requirePath) => {
        if (requirePath.endsWith('.cjs') || requirePath.endsWith('.json')) return match;

        const resolvedPathCjs = join(fileDir, `${requirePath}.cjs`);
        const resolvedPath = join(fileDir, requirePath);

        if (existsSync(resolvedPathCjs)) {
          return `require('${requirePath}.cjs')`;
        }
        if (existsSync(resolvedPath) && statSync(resolvedPath).isDirectory()) {
          return `require('${requirePath}/index.cjs')`;
        }

        return `require('${requirePath}.cjs')`;
      }
    );

    await writeFile(fullPath, content, 'utf8');
  }
}

/** Fail the build when dist/esm .js still contains TypeScript syntax (stale hand-edited artifacts). */
function validateDistEsmJs(dir) {
  /** @type {string[]} */
  const failures = [];

  /** @param {string} current */
  function walk(current) {
    for (const name of readdirSync(current)) {
      const full = join(current, name);
      if (statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      if (!name.endsWith('.js')) continue;
      const code = readFileSync(full, 'utf8');
      try {
        transformSync(code, { loader: 'js', format: 'esm' });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`${full.replace(`${waystoneRoot}/`, '')}: ${message}`);
      }
    }
  }

  walk(dir);
  if (failures.length > 0) {
    console.error('[waystone build] dist/esm contains invalid JavaScript:');
    for (const line of failures) console.error(`  ${line}`);
    throw new Error(`[waystone build] ${failures.length} invalid dist/esm .js file(s)`);
  }
}

async function copyMapLibreWorkerAssets() {
  const dist = join(waystoneRoot, '../../node_modules/maplibre-gl/dist');
  const files = ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs'];
  for (const destDir of [
    join(waystoneRoot, 'dist/esm/providers'),
    join(waystoneRoot, 'dist/cjs/providers'),
  ]) {
    await mkdir(destDir, { recursive: true });
    for (const file of files) {
      await copyFile(join(dist, file), join(destDir, file));
    }
  }
}

async function copyMapboxWorkerAssets() {
  const dist = join(waystoneRoot, '../../node_modules/mapbox-gl/dist/esm');
  if (!existsSync(dist)) return;
  const files = readdirSync(dist).filter((name) => name.endsWith('.js') && name !== 'mapbox-gl.js');
  for (const destDir of [
    join(waystoneRoot, 'dist/esm/providers/mapbox-gl'),
    join(waystoneRoot, 'dist/cjs/providers/mapbox-gl'),
  ]) {
    await mkdir(destDir, { recursive: true });
    for (const file of files) {
      await copyFile(join(dist, file), join(destDir, file));
    }
  }
}

async function finalizeBuild() {
  await copyThemeCss();
  await copyMapLibreWorkerAssets();
  await copyMapboxWorkerAssets();
  await fixEsmImports(join(waystoneRoot, 'dist/esm'));
  await fixCjsRequires(join(waystoneRoot, 'dist/cjs'));
  validateDistEsmJs(join(waystoneRoot, 'dist/esm'));
  console.log('[waystone build] fixed ESM import and CJS require extensions');
}

/** @type {import('tsup').Options[]} */
export default [
  {
    name: 'esm',
    entry: srcEntries(),
    format: ['esm'],
    outDir: 'dist/esm',
    dts: false,
    bundle: false,
    splitting: false,
    sourcemap: false,
    clean: true,
    platform: 'node',
    tsconfig: 'config/tsconfig.build.json',
  },
  {
    name: 'cjs',
    entry: srcEntries(cjsIgnore),
    format: ['cjs'],
    outDir: 'dist/cjs',
    outExtension: () => ({ js: '.cjs' }),
    bundle: false,
    splitting: false,
    sourcemap: false,
    clean: false,
    platform: 'node',
    tsconfig: 'config/tsconfig.build.json',
    onSuccess: finalizeBuild,
  },
];
