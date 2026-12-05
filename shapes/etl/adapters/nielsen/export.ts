/**
 * Nielsen adapter export — DMA boundaries → deliver/dist/dma/{slug}.json
 *
 * CDN shape: { slug, name, geometry }. For aligned shared borders between
 * adjacent markets, source data must come from rebuild-dma (county dissolve),
 * not raw Nielsen vendor polygons.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { ensureDir, isDestOlderThan, writeJson } from '../../src/fs/io.js';
import { relFromRoot } from '../../src/adapters/root.js';
import { stepLog } from '../../src/pipeline/log.js';
import { nielsenAdapterPaths } from './paths.js';

export type NielsenDmaShape = {
  slug: string;
  name: string;
  geometry: { type: string; coordinates: unknown };
};

type RawNielsenDma = {
  slug?: string;
  name?: string;
  geometry?: NielsenDmaShape['geometry'];
  properties?: { name?: string; slug?: string };
};

function shapeSlug(filename: string): string {
  return filename.replace(/\.json$/i, '').toLowerCase();
}

export function parseNielsenDma(filePath: string): NielsenDmaShape | null {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawNielsenDma;
  const slug = (raw.slug ?? raw.properties?.slug ?? shapeSlug(path.basename(filePath))).toLowerCase();
  const name = raw.name ?? raw.properties?.name ?? slug;
  if (!raw.geometry) return null;
  return { slug, name, geometry: raw.geometry };
}


export function listNielsenDmaShapes(sourceDir: string): NielsenDmaShape[] {
  if (!fs.existsSync(sourceDir)) return [];

  const shapes: NielsenDmaShape[] = [];
  const files = fs
    .readdirSync(sourceDir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json');

  for (const name of files) {
    const parsed = parseNielsenDma(path.join(sourceDir, name));
    if (parsed) shapes.push(parsed);
  }

  return shapes.sort((a, b) => a.slug.localeCompare(b.slug));
}

export function exportNielsenDma(options: {
  sourceDir?: string;
  destDir?: string;
  dryRun?: boolean;
  /** Write extensionless `{slug}` (globe CDN) instead of `{slug}.json`. */
  extensionless?: boolean;
  /** Write bundled `all.json` with all DMAs in one FeatureCollection. */
  writeBundleAll?: boolean;
} = {}): { count: number; destDir: string } {
  const sourceDir = options.sourceDir ?? nielsenAdapterPaths.data;
  const destDir = options.destDir ?? path.join(nielsenAdapterPaths.deliverBuild, 'dma');
  const dryRun = options.dryRun ?? false;
  const extensionless = options.extensionless ?? false;
  const writeBundleAll = options.writeBundleAll ?? false;

  if (!fs.existsSync(sourceDir)) {
    throw new Error(`nielsen export: missing ${relFromRoot(sourceDir)} — run: yarn shapes adapter build nielsen`);
  }

  const files = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.json') && name !== 'index.json');
  if (files.length === 0) {
    throw new Error(`nielsen export: no DMA JSON in ${relFromRoot(sourceDir)}`);
  }

  if (!dryRun) {
    ensureDir(destDir);
  }

  const allFeatures: GeoJSON.Feature[] = [];
  let count = 0;
  let preserved = 0;
  
  for (const name of files) {
    const srcPath = path.join(sourceDir, name);
    const parsed = parseNielsenDma(srcPath);
    if (!parsed) continue;
    
    if (!dryRun) {
      const destName = extensionless ? parsed.slug : `${parsed.slug}.json`;
      const destPath = path.join(destDir, destName);
      const sourceMtimeMs = fs.statSync(srcPath).mtimeMs;
      if (!isDestOlderThan(destPath, sourceMtimeMs)) {
        preserved += 1;
      } else {
        writeJson(destPath, parsed);
      }
    }
    
    if (writeBundleAll) {
      allFeatures.push({
        type: 'Feature',
        id: parsed.slug,
        properties: { slug: parsed.slug, name: parsed.name },
        geometry: parsed.geometry as GeoJSON.Geometry,
      });
    }
    
    count++;
  }

  if (writeBundleAll && !dryRun && allFeatures.length > 0) {
    const bundle: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: allFeatures,
    };
    writeJson(path.join(destDir, 'all.json'), bundle);
  }

  if (!dryRun && preserved > 0) {
    console.log(`  ${preserved.toLocaleString()} DMA shapes preserved (source unchanged)`);
  }

  return { count, destDir };
}

export async function exportNielsen(ctx: AdapterPhaseContext = {}): Promise<void> {
  const log = stepLog('export', 'nielsen', {
    purpose: 'DMA boundaries → adapters/nielsen/deliver/dist/dma/{slug}.json',
  });

  const { count, destDir } = exportNielsenDma({ dryRun: ctx.dryRun });
  log.stat('dma files', String(count));
  log.line(`output: ${relFromRoot(destDir)}`);
  log.done(ctx.dryRun ? 'nielsen export dry-run' : 'nielsen export done');
}
