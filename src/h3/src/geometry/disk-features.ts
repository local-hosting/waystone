import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { h3ToPolygon, unwrapPolygonRingLongitudes } from '../geometry/boundary';
import { h3Neighbors } from '../adjacency/neighbors';
import { h3SetToMultiPolygon } from '../geometry/polygon';

export type H3DiskToFeatureCollectionOptions = {
  /** Merged into every feature's properties. */
  properties?: Record<string, unknown>;
};

const WORLD_MASK_RING: number[][] = [
  [-180, -85],
  [180, -85],
  [180, 85],
  [-180, 85],
  [-180, -85],
];

/**
 * Build a GeoJSON FeatureCollection for an H3 cell and its k-ring (`gridDisk`).
 *
 * Each feature is a Polygon with `h3Index` and `isCenter` properties.
 * Invalid cells are skipped.
 *
 * @param h3Index - Center H3 cell id
 * @param k - Ring size passed to `gridDisk` (0 = center cell only)
 *
 * @example
 * ```typescript
 * const fc = h3DiskToFeatureCollection('892a1072c97ffff', 2);
 * map.getSource('h3-ring').setData(fc);
 * ```
 */
export function h3DiskToFeatureCollection(
  h3Index: string,
  k: number = 0,
  options: H3DiskToFeatureCollectionOptions = {}
): FeatureCollection<Polygon> {
  const ringK = Math.max(0, k);
  const cells = ringK === 0 ? [h3Index] : h3Neighbors(h3Index, ringK);
  const extra = options.properties ?? {};

  const features: Feature<Polygon>[] = [];

  for (const cellId of cells) {
    const geometry = h3ToPolygon(cellId);
    if (!geometry) continue;

    features.push({
      type: 'Feature',
      id: cellId,
      geometry,
      properties: {
        h3Index: cellId,
        isCenter: cellId === h3Index,
        ...extra,
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * World polygon with holes for an H3 cell and optional `gridDisk` neighbors.
 * Used by `ws-h3` `mask-outside` so the clear region can include a border ring.
 */
export function h3OutsideMaskFeatureCollection(
  h3Index: string,
  k: number = 0,
): FeatureCollection<Polygon> | null {
  try {
    const ringK = Math.max(0, k);
    const cells = ringK === 0 ? [h3Index] : h3Neighbors(h3Index, ringK);
    const multipoly = h3SetToMultiPolygon(cells);
    const holes = multipoly.coordinates
      .map((poly) => poly[0])
      .filter((ring): ring is number[][] => Array.isArray(ring) && ring.length >= 4)
      .map(unwrapMaskHoleRing);
    if (holes.length === 0) return null;

    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { type: 'h3-outside-mask' },
          geometry: {
            type: 'Polygon',
            coordinates: [worldMaskRingForHoles(holes), ...holes],
          },
        },
      ],
    };
  } catch {
    return null;
  }
}

/** Keep mask holes on the same continuous longitudes as the drawn H3 ring. */
function unwrapMaskHoleRing(ring: number[][]): number[][] {
  const closed =
    ring.length > 1 &&
    ring[0]?.[0] === ring[ring.length - 1]?.[0] &&
    ring[0]?.[1] === ring[ring.length - 1]?.[1];
  const openRing = (closed ? ring.slice(0, -1) : ring).map(
    ([lng, lat]) => [lng, lat] as [number, number],
  );
  const unwrapped = unwrapPolygonRingLongitudes(openRing);
  const first = unwrapped[0];
  if (!first) return ring;
  return [...unwrapped, [first[0], first[1]]];
}

/** Widen the world mask just enough to contain antimeridian-unwrapped holes. */
function worldMaskRingForHoles(holes: number[][][]): number[][] {
  let minLng = WORLD_MASK_RING[0]?.[0] ?? -180;
  let maxLng = WORLD_MASK_RING[1]?.[0] ?? 180;
  for (const hole of holes) {
    for (const point of hole) {
      const lng = point[0];
      if (typeof lng !== 'number' || !Number.isFinite(lng)) continue;
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
    }
  }
  return [
    [minLng, -85],
    [maxLng, -85],
    [maxLng, 85],
    [minLng, 85],
    [minLng, -85],
  ];
}
