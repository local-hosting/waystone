/**
 * County GeoJSON for Globe CDN — fips, name, and map-color indexing (dmaSlug + region).
 */

import { canonicalDmaSlug } from '../georef/county-dma-index.js';
import type { GeorefUsRegionId } from '../types/georef-regions.js';
import type { CountyFeature } from '../types/county-feature.js';

export type CdnCountyProperties = {
  fips: string;
  name: string;
  dmaSlug?: string;
  region?: GeorefUsRegionId;
};

export type CdnCountyContext = {
  dmaRegionBySlug?: Readonly<Record<string, GeorefUsRegionId>>;
};

export function countyDisplayName(
  properties: CountyFeature['properties'] | undefined,
  fallbackFips?: string
): string {
  const name = properties?.name ?? properties?.countyName;
  if (typeof name === 'string' && name.trim()) return name.trim();
  return fallbackFips ?? '';
}

export function toCdnCountyFeature(
  feature: CountyFeature,
  context: CdnCountyContext = {}
): CountyFeature {
  const fips = feature.properties?.fips;
  if (!fips) return feature;

  const dmaSlugRaw = feature.properties?.dmaSlug?.trim();
  const dmaSlug = dmaSlugRaw ? canonicalDmaSlug(dmaSlugRaw) : undefined;
  const region = dmaSlug ? context.dmaRegionBySlug?.[dmaSlug] : undefined;

  return {
    type: 'Feature',
    geometry: feature.geometry,
    id: feature.id ?? fips,
    properties: {
      fips,
      name: countyDisplayName(feature.properties, fips),
      ...(dmaSlug ? { dmaSlug } : {}),
      ...(region ? { region } : {}),
    },
  };
}

export function toCdnCountyCollection(
  features: CountyFeature[],
  context: CdnCountyContext = {}
): { type: 'FeatureCollection'; features: CountyFeature[] } {
  return {
    type: 'FeatureCollection',
    features: features.map((feature) => toCdnCountyFeature(feature, context)),
  };
}
