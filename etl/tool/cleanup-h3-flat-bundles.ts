/**
 * One-shot: merge legacy flat h3/{cellId}.json into h3/r{N}/{cellId}.json, then delete flats.
 * Also removes h3/layers/ and stale tier dirs not in h3/index.json.
 *
 * Usage: node --import tsx pipeline/scripts/cleanup-h3-flat-bundles.ts [publishRoot]
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  pruneStaleH3CellBundlesFromCatalog,
  pruneStaleH3CrosswalkTiersFromCatalog,
  pruneStaleH3LayersDir,
} from '../core/crosswalk/prune-crosswalk-dist.js';
import { shapesPublishPath } from '../src/pipeline/workspace/data-home.js';

type FlatBundle = {
  version?: number;
  cellId?: string;
  resolution?: number;
  layers?: { county?: unknown; dma?: unknown };
  county?: unknown;
  dma?: unknown;
  zips?: string[];
};

function extractGeometry(flat: FlatBundle): { county?: unknown; dma?: unknown } {
  if (flat.county || flat.dma) {
    return {
      ...(flat.county ? { county: flat.county } : {}),
      ...(flat.dma ? { dma: flat.dma } : {}),
    };
  }
  if (flat.layers) {
    return {
      ...(flat.layers.county ? { county: flat.layers.county } : {}),
      ...(flat.layers.dma ? { dma: flat.layers.dma } : {}),
    };
  }
  return {};
}

function mergeFlatIntoTier(destRoot: string, flatPath: string): 'merged' | 'moved' | 'skipped' {
  const flatName = path.basename(flatPath);
  const flat = JSON.parse(fs.readFileSync(flatPath, 'utf8')) as FlatBundle;
  const cellId = (flat.cellId ?? flatName.replace(/\.json$/, '')).toLowerCase();
  const resolution = flat.resolution;
  if (!resolution || resolution < 0) return 'skipped';

  const geometry = extractGeometry(flat);
  if (!geometry.county && !geometry.dma) return 'skipped';

  const tierDir = path.join(destRoot, 'h3', `r${resolution}`);
  fs.mkdirSync(tierDir, { recursive: true });
  const tierPath = path.join(tierDir, `${cellId}.json`);

  const existing = fs.existsSync(tierPath)
    ? (JSON.parse(fs.readFileSync(tierPath, 'utf8')) as FlatBundle)
    : null;

  const merged = {
    version: 2,
    resolution,
    cellId,
    ...(existing?.zips ? { zips: existing.zips } : flat.zips ? { zips: flat.zips } : {}),
    ...geometry,
  };

  fs.writeFileSync(tierPath, `${JSON.stringify(merged)}\n`);
  fs.unlinkSync(flatPath);

  return existing ? 'merged' : 'moved';
}

function main(): void {
  const destRoot = process.argv[2]?.trim() || shapesPublishPath();

  const h3Dir = path.join(destRoot, 'h3');
  if (!fs.existsSync(h3Dir)) {
    console.error(`missing ${h3Dir}`);
    process.exit(1);
  }

  const flatFiles = fs
    .readdirSync(h3Dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json') && entry.name !== 'index.json')
    .map((entry) => path.join(h3Dir, entry.name));

  console.log(`publish root: ${destRoot}`);
  console.log(`flat bundles to process: ${flatFiles.length.toLocaleString()}`);

  let merged = 0;
  let moved = 0;
  let skipped = 0;
  const start = Date.now();

  for (let i = 0; i < flatFiles.length; i++) {
    const flatPath = flatFiles[i]!;
    const result = mergeFlatIntoTier(destRoot, flatPath);
    if (result === 'merged') merged += 1;
    else if (result === 'moved') moved += 1;
    else skipped += 1;

    if ((i + 1) % 500 === 0 || i + 1 === flatFiles.length) {
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(
        `  ${(i + 1).toLocaleString()}/${flatFiles.length.toLocaleString()} (${elapsed}s) merged=${merged} moved=${moved} skipped=${skipped}`
      );
    }
  }

  const flatPrune = pruneStaleH3CellBundlesFromCatalog(destRoot);
  const layersPrune = pruneStaleH3LayersDir(destRoot);
  const tierPrune = pruneStaleH3CrosswalkTiersFromCatalog(destRoot);

  const indexPath = path.join(h3Dir, 'index.json');
  if (fs.existsSync(indexPath)) {
    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as {
      geometry?: Record<string, unknown>;
    };
    const bundleCount = merged + moved;
    if (bundleCount > 0) {
      index.geometry = {
        version: 1,
        countyMinZoom: 7,
        keys: ['county', 'dma'],
        resolutions: index.geometry?.resolutions ?? [0, 1, 2, 3, 4],
        bundleCount,
        ...(index.geometry ?? {}),
      };
      index.geometry.bundleCount = bundleCount;
      fs.writeFileSync(indexPath, `${JSON.stringify(index)}\n`);
      console.log(`updated h3/index.json geometry.bundleCount=${bundleCount}`);
    }
  }

  const remainingFlat = fs
    .readdirSync(h3Dir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json').length;

  console.log('done');
  console.log(`  merged into existing tier shards: ${merged.toLocaleString()}`);
  console.log(`  moved to new tier shards: ${moved.toLocaleString()}`);
  console.log(`  skipped: ${skipped.toLocaleString()}`);
  console.log(`  flat prune removed: ${flatPrune.removedPaths.length.toLocaleString()}`);
  console.log(`  layers dir removed: ${layersPrune.removedPaths.length}`);
  console.log(`  stale tier dirs removed: ${tierPrune.removedPaths.map((p) => path.basename(p)).join(', ') || 'none'}`);
  console.log(`  remaining flat h3/*.json (excl index): ${remainingFlat}`);
}

main();
