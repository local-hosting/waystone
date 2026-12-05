#!/usr/bin/env node
/**
 * Repair @geokit/* portal symlinks under node_modules (Yarn Berry zip paths can go stale).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const geokitRoot = path.join(repoRoot, 'node_modules/@local-hosting/geokit');
const aliasRoot = path.join(repoRoot, 'node_modules/@geokit');

if (!fs.existsSync(geokitRoot)) {
  process.exit(0);
}

const links = {
  core: '../@local-hosting/geokit/src/core',
  crosswalk: '../@local-hosting/geokit/src/crosswalk',
  env: '../@local-hosting/geokit/src/env',
  h3: '../@local-hosting/geokit/src/h3',
  ui: '../@local-hosting/geokit/src/ui',
  service: '../@local-hosting/geokit/src/service',
  esri: '../@local-hosting/geokit/src/providers/esri',
  foursquare: '../@local-hosting/geokit/src/providers/foursquare',
  google: '../@local-hosting/geokit/src/providers/google',
  here: '../@local-hosting/geokit/src/providers/here',
  mapbox: '../@local-hosting/geokit/src/providers/mapbox',
  maptiler: '../@local-hosting/geokit/src/providers/maptiler',
  osm: '../@local-hosting/geokit/src/providers/osm',
};

fs.mkdirSync(aliasRoot, { recursive: true });
for (const [name, target] of Object.entries(links)) {
  const linkPath = path.join(aliasRoot, name);
  try {
    if (fs.existsSync(linkPath)) fs.unlinkSync(linkPath);
  } catch {
    /* ignore */
  }
  fs.symlinkSync(target, linkPath);
}
