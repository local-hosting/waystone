/** Public place geopoint — map boot (brand from catalog slug index at hydrate). */

export const PUBLIC_PLACES_SCHEMA_VERSION = 1;

export type PublicPlacePoint = {
  slug: string;
  lng: number;
  lat: number;
  googlePlaceId?: string;
};

export type PublicPlacesGeotypePayload = {
  version: number;
  geotype: string;
  points: PublicPlacePoint[];
};

export type PublicPlacesGeotypeCatalogV1 = {
  version: 1;
  geotypeCount: number;
  entries: Array<{
    geotype: string;
    locker: string;
    count: number;
  }>;
};

/** Invert platform.ref.brands index: slug → brand slug. */
export function slugToBrandIndex(
  brands: Record<string, string[]>
): Map<string, string> {
  const out = new Map<string, string>();
  for (const [brand, slugs] of Object.entries(brands)) {
    const key = brand.trim().toLowerCase();
    for (const slug of slugs) {
      const s = slug.trim();
      if (s) out.set(s, key);
    }
  }
  return out;
}
