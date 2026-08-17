/**
 * Build DMA PMTiles for geo-catalog locker publish (tippecanoe CLI required).
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import {
  listNielsenDmaShapes,
  type NielsenDmaShape,
} from '../../adapters/nielsen/export.js';
import {
  GEOREF_DMA_PMTILES_LAYER,
  type GeorefDmaPmtilesBuilt,
} from '../types/georef-dma-pmtiles.js';
import { splitPmtilesIntoParts } from './dma-pmtiles-shard.js';

export const DMA_PMTILES_MIN_ZOOM = 0;
export const DMA_PMTILES_MAX_ZOOM = 10;

export type BuildDmaPmtilesResult = {
  ok: boolean;
  built?: GeorefDmaPmtilesBuilt;
  warning?: string;
};

export function resolveTippecanoeBin(): string | null {
  const fromEnv = process.env.TIPPECANOE_BIN?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;

  const common = ['/opt/homebrew/bin/tippecanoe', '/usr/local/bin/tippecanoe'];
  for (const candidate of common) {
    if (fs.existsSync(candidate)) return candidate;
  }

  try {
    const found = execFileSync('which', ['tippecanoe'], { encoding: 'utf8' }).trim();
    return found || null;
  } catch {
    return null;
  }
}

export function buildDmaFeatureCollection(sourceDir: string): FeatureCollection {
  const shapes = listNielsenDmaShapes(sourceDir);
  const features: Feature[] = shapes.map((shape: NielsenDmaShape) => ({
    type: 'Feature',
    id: shape.slug,
    properties: {
      slug: shape.slug,
      name: shape.name,
    },
    geometry: shape.geometry as Geometry,
  }));

  return { type: 'FeatureCollection', features };
}

export function buildDmaPmtilesForLocker(options: {
  sourceDir?: string;
  skipTiles?: boolean;
} = {}): BuildDmaPmtilesResult {
  if (options.skipTiles) {
    return { ok: false, warning: 'skipped' };
  }

  const sourceDir = options.sourceDir ?? nielsenAdapterPaths.data;
  if (!fs.existsSync(sourceDir)) {
    return {
      ok: false,
      warning: `missing nielsen DMA shapes at ${sourceDir}`,
    };
  }

  const tippecanoe = resolveTippecanoeBin();
  if (!tippecanoe) {
    return {
      ok: false,
      warning: 'tippecanoe not found — install with: brew install tippecanoe',
    };
  }

  const collection = buildDmaFeatureCollection(sourceDir);
  if (collection.features.length === 0) {
    return { ok: false, warning: 'no DMA features in nielsen data dir' };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'corio-dma-pmtiles-'));
  const inputPath = path.join(tmpDir, 'dma.geojson');
  const outputPath = path.join(tmpDir, 'dma.pmtiles');

  try {
    fs.writeFileSync(inputPath, `${JSON.stringify(collection)}\n`, 'utf8');
    execFileSync(
      tippecanoe,
      [
        '-o',
        outputPath,
        '-l',
        GEOREF_DMA_PMTILES_LAYER,
        '--force',
        `-Z${DMA_PMTILES_MIN_ZOOM}`,
        `-z${DMA_PMTILES_MAX_ZOOM}`,
        '--use-attribute-for-id=slug',
        '--detect-shared-borders',
        '--no-simplification-of-shared-nodes',
        '--no-line-simplification',
        '--coalesce-densest-as-needed=false',
        '--drop-densest-as-needed=false',
        inputPath,
      ],
      { stdio: 'pipe' }
    );

    const bytes = fs.readFileSync(outputPath);
    const built = splitPmtilesIntoParts(bytes, {
      minzoom: DMA_PMTILES_MIN_ZOOM,
      maxzoom: DMA_PMTILES_MAX_ZOOM,
      featureCount: collection.features.length,
    });

    return { ok: true, built };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, warning: `tippecanoe failed: ${message}` };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
