/**
 * Resolve county shapes for globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { relFromRoot } from '../../src/adapters/root.js';


export function tryResolveShapesCdnCountiesSrc(usCrosswalkBuild = US_CROSSWALK_BUILD): string | null {
  const candidates = [
    path.join(usCrosswalkBuild, 'shapes/counties/all.json'),
    path.join(usCrosswalkBuild, 'normalized/counties/all.json'),
    censusAdapterPaths.countiesAll,
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  return null;
}

export function resolveShapesCdnCountiesSrc(usCrosswalkBuild = US_CROSSWALK_BUILD): string {
  const resolved = tryResolveShapesCdnCountiesSrc(usCrosswalkBuild);
  if (!resolved) {
    throw new Error(
      `dist build: missing US county shapes — run: yarn compile or yarn ingest:us:counties`
    );
  }
  return resolved;
}
