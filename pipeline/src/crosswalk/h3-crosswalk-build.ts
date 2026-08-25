/**
 * Build global H3 cell crosswalk rollups from a native cell→postal index.
 */

import * as fs from 'fs';
import * as path from 'path';
import { ensureDir, readJson, writeJson } from '../fs/io.js';
import { invertH3ToZips, rollupH3ToZips, type H3ToZips } from './crosswalks.js';
import {
  PLATFORM_H3_REFERENCE_RESOLUTION,
  PLATFORM_H3_RESOLUTION,
} from '../h3-resolution.js';

export type H3CrosswalkBuildMeta = {
  h3R5Resolution: number;
  h3R4Resolution: number;
  h3R5CellCount: number;
  h3R4CellCount: number;
  zipCount: number;
  zipH3Index: string;
};

export type H3CrosswalkBuildResult = {
  crosswalksDir: string;
  meta: H3CrosswalkBuildMeta;
  stems: string[];
};

export function buildH3CrosswalkRollups(input: {
  zipH3IndexPath: string;
  outputDir: string;
}): H3CrosswalkBuildResult {
  if (!fs.existsSync(input.zipH3IndexPath)) {
    throw new Error(`Missing cell/postal index: ${input.zipH3IndexPath}`);
  }

  const crosswalksDir = path.join(input.outputDir, 'crosswalks');
  ensureDir(crosswalksDir);

  const h3R5ToZips = readJson<H3ToZips>(input.zipH3IndexPath);
  writeJson(path.join(crosswalksDir, 'h3-r5-to-zips.json'), h3R5ToZips);

  const h3R3ToZips = rollupH3ToZips(h3R5ToZips, 3);
  writeJson(path.join(crosswalksDir, 'h3-r3-to-zips.json'), h3R3ToZips);

  const h3R4ToZips = rollupH3ToZips(h3R5ToZips, PLATFORM_H3_REFERENCE_RESOLUTION);
  writeJson(path.join(crosswalksDir, 'h3-r4-to-zips.json'), h3R4ToZips);

  const meta: H3CrosswalkBuildMeta = {
    h3R5Resolution: PLATFORM_H3_RESOLUTION,
    h3R4Resolution: PLATFORM_H3_REFERENCE_RESOLUTION,
    h3R5CellCount: Object.keys(h3R5ToZips).length,
    h3R4CellCount: Object.keys(h3R4ToZips).length,
    zipCount: Object.keys(invertH3ToZips(h3R5ToZips)).length,
    zipH3Index: input.zipH3IndexPath,
  };
  writeJson(path.join(crosswalksDir, 'meta.json'), meta);

  return {
    crosswalksDir,
    meta,
    stems: ['h3-r5-to-zips', 'h3-r3-to-zips', 'h3-r4-to-zips', 'meta'],
  };
}

export { PLATFORM_H3_RESOLUTION };
