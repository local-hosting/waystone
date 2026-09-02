import { describe, expect, it } from 'vitest';
import {
  canonicalDmaCdnSlug,
  isLegacyDmaSlug,
  placesDataDemographicsSlugCandidates,
  slugToDmaDisplayName,
} from '../../../../app/layers/dma-slug.js';

describe('fieldwise-shapes dma slug', () => {
  it('canonicalDmaCdnSlug maps legacy bootstrap slugs', () => {
    expect(canonicalDmaCdnSlug('grand-forks')).toBe('great-falls');
    expect(canonicalDmaCdnSlug('hawaii')).toBe('honolulu');
    expect(canonicalDmaCdnSlug('austin')).toBe('austin');
  });

  it('isLegacyDmaSlug identifies retired slugs', () => {
    expect(isLegacyDmaSlug('jayess')).toBe(true);
    expect(isLegacyDmaSlug('austin')).toBe(false);
  });

  it('placesDataDemographicsSlugCandidates includes legacy and canonical forms', () => {
    const candidates = placesDataDemographicsSlugCandidates('grand-forks');
    expect(candidates).toContain('great-falls');
    expect(candidates).toContain('grand-forks');
  });

  it('slugToDmaDisplayName formats known and generic slugs', () => {
    expect(slugToDmaDisplayName('hartford-new-haven')).toBe('Hartford & New Haven, CT');
    expect(slugToDmaDisplayName('san-antonio')).toBe('San Antonio');
  });
});
