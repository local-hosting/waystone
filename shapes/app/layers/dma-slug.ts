/** Retired bootstrap / zip-catalog slugs → canonical Nielsen slug on Globe CDN. */
export const LEGACY_DMA_SLUG_ALIASES: Record<string, string> = {
  'grand-forks': 'great-falls',
  hawaii: 'honolulu',
  jayess: 'columbus-tupelo-west-point',
  laurel: 'jackson-ms',
};

/** Map legacy/bootstrap slug to the slug published on Globe CDN. */
export function canonicalDmaCdnSlug(slug: string | undefined | null): string {
  const normalized = String(slug ?? '')
    .trim()
    .toLowerCase();
  if (!normalized) return '';
  return LEGACY_DMA_SLUG_ALIASES[normalized] ?? normalized;
}

/** Alias — same normalization as CDN slug. */
export const canonicalDmaSlug = canonicalDmaCdnSlug;

/** True when the slug differs from its CDN-published canonical form. */
export function isLegacyDmaSlug(slug: string | undefined | null): boolean {
  const normalized = String(slug ?? '')
    .trim()
    .toLowerCase();
  return Boolean(normalized && LEGACY_DMA_SLUG_ALIASES[normalized]);
}

/** Candidate slugs for places-data demographics shards (legacy publish names). */
export function placesDataDemographicsSlugCandidates(
  slug: string | undefined | null
): string[] {
  const normalized = String(slug ?? '')
    .trim()
    .toLowerCase();
  if (!normalized) return [];
  const canonical = canonicalDmaCdnSlug(normalized);
  const candidates = new Set<string>([canonical, normalized]);
  for (const [legacy, canon] of Object.entries(LEGACY_DMA_SLUG_ALIASES)) {
    if (canon === canonical) {
      candidates.add(legacy);
    }
  }
  return [...candidates];
}

export function slugToDmaDisplayName(slug: string): string {
  const labels: Record<string, string> = {
    'hartford-new-haven': 'Hartford & New Haven, CT',
    flagstaff: 'Flagstaff, AZ',
    'great-falls': 'Great Falls, MT',
    'jackson-ms': 'Jackson, MS',
    'puerto-rico': 'Puerto Rico',
    prescott: 'Prescott, AZ',
  };
  const key = canonicalDmaCdnSlug(slug);
  if (labels[key]) return labels[key];
  return key
    .split('-')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ');
}
