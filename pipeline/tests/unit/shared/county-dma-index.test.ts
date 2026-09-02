import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  applyCountyDmaFromIndex,
  buildFipsToDmaMap,
  canonicalDmaSlug,
  CT_PLANNING_REGION_FIPS,
  loadCountyDmaIndex,
} from '../../../src/crosswalk/county-dma-index.js';
import { ingestPath } from '../../../src/pipeline/workspace/data-home.js';

const indexPath = path.join(ingestPath('census'), 'counties', 'index.json');

describe('county-dma-index', () => {
  it('canonicalizes retired slug aliases', () => {
    expect(canonicalDmaSlug('grand-forks')).toBe('great-falls');
    expect(canonicalDmaSlug('jayess')).toBe('columbus-tupelo-west-point');
    expect(canonicalDmaSlug('laurel')).toBe('jackson-ms');
  });

  it('maps Connecticut planning region FIPS to hartford-new-haven', () => {
    if (!fs.existsSync(indexPath)) return;
    const index = loadCountyDmaIndex(indexPath);
    expect(index).not.toBeNull();
    const byFips = buildFipsToDmaMap(index!);
    for (const fips of CT_PLANNING_REGION_FIPS) {
      expect(byFips.get(fips)?.dmaSlug).toBe('hartford-new-haven');
    }
  });

  it('prefers index assignment over stale county dma meta', () => {
    const byFips = buildFipsToDmaMap({ flagstaff: ['04005'] });
    const enriched = applyCountyDmaFromIndex(
      {
        fips: '04005',
        countyName: 'Coconino',
        dmaSlug: 'prescott',
        dmaName: 'Prescott, AZ',
      },
      byFips
    );
    expect(enriched.dmaSlug).toBe('flagstaff');
  });
});
