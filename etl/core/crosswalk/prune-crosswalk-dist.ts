/**
 * Remove stale crosswalk tier dirs and legacy flat cell bundles left by incremental dist builds.
 */

import * as fs from 'fs';
import * as path from 'path';
import { c } from '../../src/pipeline/terminal-color.js';

export type PruneStaleDistResult = {
  removedPaths: string[];
};

function removeDir(dir: string): void {
  if (!fs.existsSync(dir)) return;
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

export function pruneStaleNumberedTierDirs(
  namespaceDir: string,
  tierPrefix: string,
  activeNumbers: readonly number[],
  logLabel?: string
): PruneStaleDistResult {
  const active = new Set(activeNumbers);
  const removedPaths: string[] = [];
  if (!fs.existsSync(namespaceDir)) return { removedPaths };

  const tierPattern = new RegExp(`^${tierPrefix}(\\d+)$`);
  for (const entry of fs.readdirSync(namespaceDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const match = tierPattern.exec(entry.name);
    if (!match) continue;
    const tierNumber = Number(match[1]);
    if (active.has(tierNumber)) continue;
    const tierDir = path.join(namespaceDir, entry.name);
    removeDir(tierDir);
    removedPaths.push(tierDir);
  }

  if (removedPaths.length > 0 && logLabel) {
    console.log(
      `  ${c.dim(logLabel)}  removed ${removedPaths.length} stale tier dir(s): ${removedPaths
        .map((tierDir) => path.basename(tierDir))
        .join(', ')}`
    );
  }

  return { removedPaths };
}

export function pruneStaleH3CrosswalkTiersFromCatalog(destRoot: string): PruneStaleDistResult {
  const catalogPath = path.join(destRoot, 'h3', 'index.json');
  if (!fs.existsSync(catalogPath)) return { removedPaths: [] };

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
    tiers?: { resolution: number }[];
  };
  const resolutions = (catalog.tiers ?? []).map((tier) => tier.resolution);
  return pruneStaleNumberedTierDirs(
    path.join(destRoot, 'h3'),
    'r',
    resolutions,
    'h3 crosswalk'
  );
}

export function pruneStaleGeohashCrosswalkTiersFromCatalog(destRoot: string): PruneStaleDistResult {
  const catalogPath = path.join(destRoot, 'gh', 'index.json');
  if (!fs.existsSync(catalogPath)) return { removedPaths: [] };

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
    tiers?: { precision: number }[];
  };
  const precisions = (catalog.tiers ?? []).map((tier) => tier.precision);
  return pruneStaleNumberedTierDirs(
    path.join(destRoot, 'gh'),
    'p',
    precisions,
    'geohash crosswalk'
  );
}

export function pruneStaleH3LayersDir(destRoot: string): PruneStaleDistResult {
  const layersDir = path.join(destRoot, 'h3', 'layers');
  const removedPaths: string[] = [];
  if (!fs.existsSync(layersDir)) return { removedPaths };

  removeDir(layersDir);
  removedPaths.push(layersDir);
  console.log(`  ${c.dim('h3')}         removed legacy h3/layers/`);
  return { removedPaths };
}

export function pruneStaleH3CellBundlesFromCatalog(destRoot: string): PruneStaleDistResult {
  const h3Dir = path.join(destRoot, 'h3');
  if (!fs.existsSync(h3Dir)) return { removedPaths: [] };

  const removedPaths: string[] = [];

  for (const entry of fs.readdirSync(h3Dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    if (entry.name === 'index.json') continue;
    const bundlePath = path.join(h3Dir, entry.name);
    fs.unlinkSync(bundlePath);
    removedPaths.push(bundlePath);
  }

  if (removedPaths.length > 0) {
    console.log(
      `  ${c.dim('h3')}         removed ${removedPaths.length.toLocaleString()} legacy flat h3/*.json bundle(s)`
    );
  }

  return { removedPaths };
}
