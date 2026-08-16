import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { demoCdnIdentityPlugin } from './demo-cdn-identity-plugin.js';
import {
  demoLocalGlobeCdnPlugin,
  hasLocalGlobeCdnMarkets,
  resolveLocalGlobeCdnBuildRoot,
} from './demo-local-globe-cdn-plugin.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(__dirname, '../..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, '');
  const localCdnBuild = resolveLocalGlobeCdnBuildRoot(env);
  const useLocalGlobeCdn = hasLocalGlobeCdnMarkets(localCdnBuild);
  const configuredCdnUrl = env.GLOBE_CDN_URL || env.GEOKIT_GLOBE_CDN_URL || '';
  const globeCdnUrl = configuredCdnUrl || (useLocalGlobeCdn ? '' : 'https://mapto.link');

  return {
    root: resolve(__dirname, '..'),
    plugins: [demoLocalGlobeCdnPlugin({ env }), demoCdnIdentityPlugin(env)],
    resolve: {
      alias: {
        'maplibre-gl': resolve(repoRoot, 'node_modules/maplibre-gl/dist/maplibre-gl-dev.js'),
      },
      preserveSymlinks: false,
    },
    server: {
      port: 3010,
      open: env.GLOBE_DEMO_OPEN || '/cdn/index.html',
      host: true,
      fs: {
        allow: [repoRoot, resolve(repoRoot, '../../packages/geokit')],
      },
    },
    define: {
      'import.meta.env.MAPTILER_KEY': JSON.stringify(env.MAPTILER_KEY),
      'import.meta.env.MAPBOX_TOKEN': JSON.stringify(env.MAPBOX_TOKEN),
      'import.meta.env.GEOKIT_GLOBE_CDN_URL': JSON.stringify(globeCdnUrl),
      'import.meta.env.GEOKIT_LOCAL_GLOBE_CDN': JSON.stringify(useLocalGlobeCdn),
      'process.env.GLOBE_CDN_URL': JSON.stringify(globeCdnUrl),
      'process.env.GEOKIT_GLOBE_CDN_URL': JSON.stringify(globeCdnUrl),
    },
  };
});
