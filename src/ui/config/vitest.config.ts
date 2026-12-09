import { defineConfig } from 'vitest/config';
import path from 'path';
import {
  loadWaystoneVitestAliases,
  vitestAliasEntries,
} from '../../../config/vitest.aliases.js';

const uiRoot = path.resolve(__dirname, '..');
const waystoneRoot = path.resolve(__dirname, '../../..');
const coreDist = path.join(waystoneRoot, 'src/core/dist/esm');

const generated = vitestAliasEntries(loadWaystoneVitestAliases(waystoneRoot));

export default defineConfig({
  server: {
    fs: {
      allow: [waystoneRoot],
    },
  },
  resolve: {
    alias: [
      ...generated,
      { find: 'vue', replacement: path.join(waystoneRoot, 'node_modules/vue') },
      // UI test-only: elements-lite resolves to core dist in this suite
      { find: './elements-lite.js', replacement: path.join(coreDist, 'index.js') },
    ],
  },
  test: {
    root: uiRoot,
    name: '@local-hosting/waystone/ui',
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['../core/tests/setup/happy-dom-polyfills.ts'],
    hookTimeout: 60000,
    testTimeout: 30000,
    exclude: ['**/node_modules/**', '**/dist/**', '**/tests/unit/ui/browser/**'],
    pool: 'forks',
    env: {
      MAPTILER_KEY: process.env.MAPTILER_KEY || '',
      MAPBOX_TOKEN: process.env.MAPBOX_TOKEN || '',
    },
  },
});
