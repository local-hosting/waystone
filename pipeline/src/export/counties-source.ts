/**
 * Resolve county shapes for globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { GEO_PIPELINE_ROOT, GEOREF_BUILD } from '../repo-paths.js';
import { relFromRoot } from '../adapters/root.js';

const LEGACY_GEOREF_BUILD = path.join(GEO_PIPELINE_ROOT, 'build/us-geo-index');


export function tryResolveShapesCdnCountiesSrc(georefBuild = GEOREF_BUILD): string | null {
  const candidates = [
    path.join(georefBuild, 'shapes/counties/all.json'),
    path.join(georefBuild, 'normalized/counties/all.json'),
    path.join(LEGACY_GEOREF_BUILD, 'shapes/counties/all.json'),
    path.join(LEGACY_GEOREF_BUILD, 'normalized/counties/all.json'),
    censusAdapterPaths.countiesAll,
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  return null;
}

export function resolveShapesCdnCountiesSrc(georefBuild = GEOREF_BUILD): string {
  const resolved = tryResolveShapesCdnCountiesSrc(georefBuild);
  if (!resolved) {
    throw new Error(
      `dist build: missing US county shapes — run: yarn compile or yarn ingest:us:counties`
    );
  }
  return resolved;
}
