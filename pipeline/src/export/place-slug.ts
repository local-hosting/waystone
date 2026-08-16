/**
 * URL slugs for Census place (city/CDP) features — disambiguate duplicate names within a state.
 */

import { slugify } from '@doppler-group/geokit';

/** Strip accents so Montréal → montreal (not montral). */
function normalizePlaceNameForSlug(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '');
}

export type PlaceSlugInput = {
  name: string;
  placefp: string;
};

export function placeSlugBase(name: string, placefp: string): string {
  const base = slugify(normalizePlaceNameForSlug(name));
  return base.length > 0 ? base : `place-${placefp.padStart(5, '0')}`;
}

/** Assign unique slugs per state feature list (index → slug). */
export function assignPlaceSlugs(places: PlaceSlugInput[]): Map<number, string> {
  const byBase = new Map<string, number[]>();

  places.forEach((place, index) => {
    const base = placeSlugBase(place.name, place.placefp);
    const bucket = byBase.get(base) ?? [];
    bucket.push(index);
    byBase.set(base, bucket);
  });

  const slugs = new Map<number, string>();
  for (const [base, indices] of byBase) {
    if (indices.length === 1) {
      slugs.set(indices[0]!, base);
      continue;
    }
    for (const index of indices) {
      const placefp = places[index]!.placefp.padStart(5, '0');
      slugs.set(index, `${base}-${placefp}`);
    }
  }
  return slugs;
}
