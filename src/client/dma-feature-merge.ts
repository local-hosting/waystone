/**
 * Merge DMA polygon shards that share a market slug across H3 cell bundles.
 */

function normalizeDmaSlug(slug: string | undefined | null): string {
  return (slug ?? '').trim().toLowerCase();
}

function polygonParts(
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Position[][][] {
  return geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
}

export function dmaSlugFromFeature(feature: GeoJSON.Feature): string | null {
  const slug = normalizeDmaSlug(
    String((feature.properties as { slug?: string })?.slug ?? feature.id ?? '')
  );
  return slug || null;
}

export function mergeDmaFeatureGeometries(
  existing: GeoJSON.Feature,
  incoming: GeoJSON.Feature
): GeoJSON.Feature | null {
  const a = existing.geometry;
  const b = incoming.geometry;
  if (!a || !b) return null;
  if (
    (a.type !== 'Polygon' && a.type !== 'MultiPolygon') ||
    (b.type !== 'Polygon' && b.type !== 'MultiPolygon')
  ) {
    return null;
  }

  return {
    type: 'Feature',
    properties: { ...(existing.properties ?? {}), ...(incoming.properties ?? {}) },
    geometry: {
      type: 'MultiPolygon',
      coordinates: [...polygonParts(a), ...polygonParts(b)],
    },
  };
}

export function upsertDmaFeatureBySlug(
  target: Map<string, GeoJSON.Feature>,
  feature: GeoJSON.Feature
): boolean {
  const slug = dmaSlugFromFeature(feature);
  if (!slug) return false;

  const existing = target.get(slug);
  if (!existing) {
    target.set(slug, feature);
    return true;
  }

  const merged = mergeDmaFeatureGeometries(existing, feature);
  if (!merged) return false;
  target.set(slug, merged);
  return true;
}
