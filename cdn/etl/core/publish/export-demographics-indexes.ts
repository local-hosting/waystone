/**
 * Legacy — copy census demographics indexes into Globe CDN (deprecated; not run by yarn dist).
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { ensureDir, readJson, writeJson } from '../../src/fs/io.js';
import { buildH3ToDmaMap } from '../../src/crosswalk/h3-dma-index.js';
import { c } from '../../src/pipeline/terminal-color.js';
import { globeCountryRelPath } from '../../../app/paths-node.js';

export type ExportGlobeDemographicsIndexesOptions = {
  destRoot: string;
  zipH3IndexSrc?: string;
  marketCellsSrc?: string;
};

function copyJsonIfPresent(src: string, dest: string): boolean {
  if (!fs.existsSync(src)) return false;
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
  return true;
}

export function exportGlobeDemographicsIndexes(
  options: ExportGlobeDemographicsIndexesOptions
): { zipH3: boolean; marketCells: boolean } {
  const destRoot = options.destRoot;
  const indexesRel = globeCountryRelPath('us', 'indexes');
  const indexesDir = path.join(destRoot, indexesRel);

  const zipH3Src =
    options.zipH3IndexSrc ??
    path.join(censusAdapterPaths.data, 'zip-h3-index.json');
  const marketCellsSrc =
    options.marketCellsSrc ??
    path.join(censusAdapterPaths.demographicsBuild, 'market-cells.json');

  const zipH3Dest = path.join(indexesDir, 'zip-h3-index.json');
  const marketCellsDest = path.join(indexesDir, 'market-cells.json');

  const zipH3 = copyJsonIfPresent(zipH3Src, zipH3Dest);
  const marketCells = copyJsonIfPresent(marketCellsSrc, marketCellsDest);

  if (zipH3) {
    console.log(`  ${c.dim('indexes')}   zip-h3-index → /us/indexes/zip-h3-index.json`);
  } else {
    console.warn(
      `  ${c.dim('indexes')}   skipped zip-h3-index — run census ingest (yarn shapes adapter build census)`
    );
  }

  if (marketCells) {
    console.log(`  ${c.dim('indexes')}   market-cells → /us/indexes/market-cells.json`);
    const cells = readJson<Record<string, string[]>>(marketCellsDest);
    const crosswalkDir = path.join(indexesDir, 'crosswalks');
    ensureDir(crosswalkDir);
    writeJson(path.join(crosswalkDir, 'h3-to-dma.json'), buildH3ToDmaMap(cells));
    console.log(`  ${c.dim('indexes')}   h3-to-dma → /us/indexes/crosswalks/h3-to-dma.json`);
  } else {
    console.warn(
      `  ${c.dim('indexes')}   skipped market-cells — run demographics-conus shard`
    );
  }

  const navPath = path.join(destRoot, globeCountryRelPath('us', 'index.json'));
  if (fs.existsSync(navPath)) {
    const nav = JSON.parse(fs.readFileSync(navPath, 'utf8')) as {
      children?: Array<{ id: string; index?: string; description?: string }>;
    };
    const children = nav.children ?? [];
    const hasIndexes = children.some((child) => child.id === 'indexes');
    if (!hasIndexes && (zipH3 || marketCells)) {
      children.push({
        id: 'indexes',
        index: '/us/indexes',
        description: 'H3↔ZIP crosswalk and DMA market cell catalog',
      });
      nav.children = children;
      writeJson(navPath, nav);
    }
  }

  return { zipH3, marketCells };
}
