#!/usr/bin/env node
/**
 * Repair @geokit/* portal symlinks under node_modules (Yarn Berry zip paths can go stale).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const geokitRoot = path.join(repoRoot, 'node_modules/@doppler-group/geokit');
const aliasRoot = path.join(repoRoot, 'node_modules/@geokit');

if (!fs.existsSync(geokitRoot)) {
  process.exit(0);
}

const links = {
  core: '../@doppler-group/geokit/src/core',
  crosswalk: '../@doppler-group/geokit/src/crosswalk',
  env: '../@doppler-group/geokit/src/env',
  h3: '../@doppler-group/geokit/src/h3',
  ui: '../@doppler-group/geokit/src/ui',
  service: '../@doppler-group/geokit/src/service',
  esri: '../@doppler-group/geokit/src/providers/esri',
  foursquare: '../@doppler-group/geokit/src/providers/foursquare',
  google: '../@doppler-group/geokit/src/providers/google',
  here: '../@doppler-group/geokit/src/providers/here',
  mapbox: '../@doppler-group/geokit/src/providers/mapbox',
  maptiler: '../@doppler-group/geokit/src/providers/maptiler',
  osm: '../@doppler-group/geokit/src/providers/osm',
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
