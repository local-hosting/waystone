import { canadaDivisionKind } from '../client/canada-provinces.js';
import type { GlobeCountry } from './globe.js';

/** Slim place shard properties on Globe CDN (`/us/place/...`, `/ca/place/...`). */
export type CdnPlaceProperties = {
  slug?: string;
  name: string;
  geoid: string;
  placefp: string;
  /** Two-letter US state code (US places only). */
  state?: string;
  /** Two-letter Canadian province code (CA places only). */
  province?: string;
  /** Two-letter Canadian territory code (CA places only). */
  territory?: string;
  lsad?: string;
  dmaSlug?: string;
  region?: string;
};

export type CdnPlaceDivisionKind = 'state' | 'province' | 'territory';

export function cdnPlaceDivisionCode(
  properties: Pick<CdnPlaceProperties, 'state' | 'province' | 'territory'> | null | undefined
): string | null {
  if (!properties) return null;
  const state = properties.state?.trim().toLowerCase();
  if (state) return state;
  const province = properties.province?.trim().toLowerCase();
  if (province) return province;
  const territory = properties.territory?.trim().toLowerCase();
  if (territory) return territory;
  return null;
}

export function cdnPlaceDivisionKind(
  properties: Pick<CdnPlaceProperties, 'state' | 'province' | 'territory'> | null | undefined
): CdnPlaceDivisionKind | null {
  if (!properties) return null;
  if (properties.state?.trim()) return 'state';
  if (properties.province?.trim()) return 'province';
  if (properties.territory?.trim()) return 'territory';
  return null;
}

export function withCanadaPlaceDivisionCode(
  divisionCode: string,
  base: Pick<CdnPlaceProperties, 'name' | 'geoid' | 'placefp'> &
    Partial<Pick<CdnPlaceProperties, 'slug' | 'lsad'>>
): CdnPlaceProperties {
  const code = divisionCode.trim().toLowerCase();
  if (canadaDivisionKind(code) === 'territory') {
    return { ...base, territory: code };
  }
  return { ...base, province: code };
}

export function withUsPlaceStateCode(
  stateCode: string,
  base: Pick<CdnPlaceProperties, 'name' | 'geoid' | 'placefp'> &
    Partial<Pick<CdnPlaceProperties, 'slug' | 'lsad'>>
): CdnPlaceProperties {
  return { ...base, state: stateCode.trim().toLowerCase() };
}

/** Normalize legacy CA shards that still used `state` for province/territory codes. */
export function normalizeCdnPlaceProperties(
  raw: Record<string, unknown> | null | undefined,
  options?: { country?: GlobeCountry }
): CdnPlaceProperties | null {
  if (!raw) return null;
  const name = String(raw.name ?? '').trim();
  const geoid = String(raw.geoid ?? '').trim();
  const placefp = String(raw.placefp ?? '').trim();
  if (!name || !geoid || !placefp) return null;

  const base: CdnPlaceProperties = {
    name,
    geoid,
    placefp,
    ...(typeof raw.slug === 'string' && raw.slug.trim() ? { slug: raw.slug.trim().toLowerCase() } : {}),
    ...(typeof raw.lsad === 'string' && raw.lsad.trim() ? { lsad: raw.lsad.trim() } : {}),
    ...(typeof raw.dmaSlug === 'string' && raw.dmaSlug.trim() ? { dmaSlug: raw.dmaSlug.trim() } : {}),
    ...(typeof raw.region === 'string' && raw.region.trim()
      ? { region: raw.region.trim().toLowerCase() }
      : {}),
  };

  const province = typeof raw.province === 'string' ? raw.province.trim().toLowerCase() : '';
  const territory = typeof raw.territory === 'string' ? raw.territory.trim().toLowerCase() : '';
  const state = typeof raw.state === 'string' ? raw.state.trim().toLowerCase() : '';

  if (province) return { ...base, province };
  if (territory) return { ...base, territory };

  if (state) {
    if (options?.country === 'ca') {
      return withCanadaPlaceDivisionCode(state, base);
    }
    return { ...base, state };
  }

  return base;
}
