/**
 * Resolve Census TIGER state boundaries for globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { relFromRoot } from '../../src/adapters/root.js';

export function resolveShapesCdnStatesSrc(usCrosswalkBuild = US_CROSSWALK_BUILD): string {
  const candidates = [
    path.join(usCrosswalkBuild, 'shapes/states/all.json'),
    censusAdapterPaths.statesAll,
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  throw new Error(
    `cdn export: missing state shapes — run: yarn shapes sync tiger-state (writes ${relFromRoot(censusAdapterPaths.statesAll)})`
  );
}

export function readStateFeatures(statesSrc: string): Feature<Polygon | MultiPolygon>[] {
  const raw = JSON.parse(fs.readFileSync(statesSrc, 'utf8')) as {
    features?: Feature<Polygon | MultiPolygon>[];
  };
  return raw.features ?? [];
}
