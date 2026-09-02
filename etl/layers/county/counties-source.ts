/**
 * Resolve county shapes for globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { GEO_PIPELINE_ROOT, CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { relFromRoot } from '../../src/adapters/root.js';

const LEGACY_CROSSWALK_BUILD = path.join(GEO_PIPELINE_ROOT, 'build/us-geo-index');


export function tryResolveShapesCdnCountiesSrc(crosswalkBuild = CROSSWALK_BUILD): string | null {
  const candidates = [
    path.join(crosswalkBuild, 'shapes/counties/all.json'),
    path.join(crosswalkBuild, 'normalized/counties/all.json'),
    path.join(LEGACY_CROSSWALK_BUILD, 'shapes/counties/all.json'),
    path.join(LEGACY_CROSSWALK_BUILD, 'normalized/counties/all.json'),
    censusAdapterPaths.countiesAll,
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  return null;
}

export function resolveShapesCdnCountiesSrc(crosswalkBuild = CROSSWALK_BUILD): string {
  const resolved = tryResolveShapesCdnCountiesSrc(crosswalkBuild);
  if (!resolved) {
    throw new Error(
      `dist build: missing US county shapes — run: yarn compile or yarn ingest:us:counties`
    );
  }
  return resolved;
}
