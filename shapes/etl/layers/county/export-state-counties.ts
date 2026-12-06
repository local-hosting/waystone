/**
 * Per-state county FeatureCollections for browse map outlines (`/us/state/{st}/counties.json`).
 */

import * as path from 'path';
import { FIPS_TO_STATE } from '../../src/census/fips-to-state.js';
import { writeJsonIfStale } from '../../src/fs/io.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { globeCountryRelPath, globeStateCountiesShardUrl } from '../../../app/paths-node.js';
import { toCdnCountyCollection, type CdnCountyContext } from './county-cdn-feature.js';

export function exportStateCountyCollections(options: {
  destRoot: string;
  countyFeatures: CountyFeature[];
  sourceMtimeMs: number;
  context?: CdnCountyContext;
}): { shardCount: number; shardUrls: string[] } {
  const groups = new Map<string, CountyFeature[]>();

  for (const feature of options.countyFeatures) {
    const fips = feature.properties?.fips;
    if (!fips) continue;
    const stateFips = String(fips).slice(0, 2).padStart(2, '0');
    const stateCode = FIPS_TO_STATE[stateFips];
    if (!stateCode) continue;
    const bucket = groups.get(stateCode) ?? [];
    bucket.push(feature);
    groups.set(stateCode, bucket);
  }

  const shardUrls: string[] = [];
  for (const [stateCode, features] of groups) {
    const shardUrl = globeStateCountiesShardUrl(stateCode);
    writeJsonIfStale(
      path.join(options.destRoot, globeCountryRelPath('us', 'state', stateCode, 'counties.json')),
      toCdnCountyCollection(features, options.context),
      options.sourceMtimeMs
    );
    shardUrls.push(shardUrl);
  }

  shardUrls.sort();
  return { shardCount: groups.size, shardUrls };
}
