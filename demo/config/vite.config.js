import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { demoCdnIdentityPlugin } from './demo-cdn-identity-plugin.js';
import {
  demoLocalShapesCdnPlugin,
  hasLocalShapesCdnMarkets,
  resolveLocalShapesCdnBuildRoot,
} from './demo-local-globe-cdn-plugin.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(__dirname, '../..');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, '');
  const localCdnBuild = resolveLocalShapesCdnBuildRoot(env);
  const useLocalShapesCdn = hasLocalShapesCdnMarkets(localCdnBuild);
  const configuredCdnUrl = env.FW_SHAPES_CDN_URL || '';
  const shapesCdnUrl = configuredCdnUrl || (useLocalShapesCdn ? '' : 'https://mapto.link');

  return {
    root: resolve(__dirname, '..'),
    plugins: [demoLocalShapesCdnPlugin({ env }), demoCdnIdentityPlugin(env)],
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
        allow: [repoRoot, resolve(repoRoot, '../geokit/packages/core'), resolve(repoRoot, '../geokit/packages/ui')],
      },
    },
    define: {
      'import.meta.env.MAPTILER_KEY': JSON.stringify(env.MAPTILER_KEY),
      'import.meta.env.MAPBOX_TOKEN': JSON.stringify(env.MAPBOX_TOKEN),
      'import.meta.env.FW_SHAPES_CDN_URL': JSON.stringify(shapesCdnUrl),
      'import.meta.env.GEOKIT_LOCAL_FW_SHAPES': JSON.stringify(useLocalShapesCdn),
      'process.env.FW_SHAPES_CDN_URL': JSON.stringify(shapesCdnUrl),
      'process.env.FW_SHAPES_CDN_URL': JSON.stringify(shapesCdnUrl),
    },
  };
});
