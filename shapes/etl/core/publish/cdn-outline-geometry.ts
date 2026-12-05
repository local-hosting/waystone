/**
 * CDN outline geometry — exterior rings only, no interior holes.
 */

import type { GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  geojsonToTopology,
  roundGeometry,
  stripAcuteOuterRingSpikes,
  stripDegenerateInteriorRings,
  topoMerge,
  unionAll,
} from '@local-hosting/waystone/core';

const GEO_PRECISION = 5;

export const CDN_OUTLINE_STRIP_DEGENERATE_OPTIONS = {
  minHoleWidthM2: 500,
} as const;

const CDN_OUTLINE_ORTHOGONAL_NOTCH_MAX_LEG_M = 750;

type Position = [number, number];

function ringInteriorAngleDeg(prev: Position, cur: Position, next: Position): number {
  const v1x = prev[0] - cur[0];
  const v1y = prev[1] - cur[1];
  const v2x = next[0] - cur[0];
  const v2y = next[1] - cur[1];
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 === 0 || m2 === 0) return 180;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function segmentLengthM(a: Position, b: Position): number {
  const midLat = (a[1] + b[1]) / 2;
  const metersPerDegLat = 111_320;
  const metersPerDegLon = 111_320 * Math.cos((midLat * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * metersPerDegLon, (b[1] - a[1]) * metersPerDegLat);
}

function openRingPoints(ring: Position[]): Position[] {
  if (ring.length < 2) return [...ring];
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  return [...ring];
}

function closeRingPoints(points: Position[]): Position[] {
  if (points.length === 0) return points;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (first[0] === last[0] && first[1] === last[1]) return points;
  return [...points, [first[0], first[1]]];
}

/** Drop short ~90° union notches that read as inward lines when stroked. */
function stripOuterRingOrthogonalNotches(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const stripRing = (ring: Position[]): Position[] => {
    let open = openRingPoints(ring);
    if (open.length < 3) return closeRingPoints(open);

    for (let pass = 0; pass < 32; pass++) {
      const next: Position[] = [];
      let removed = false;
      for (let i = 0; i < open.length; i++) {
        const prev = open[(i - 1 + open.length) % open.length]!;
        const cur = open[i]!;
        const nxt = open[(i + 1) % open.length]!;
        const angle = ringInteriorAngleDeg(prev, cur, nxt);
        const isShortOrthogonalCorner =
          angle >= 82 &&
          angle <= 98 &&
          segmentLengthM(prev, cur) <= CDN_OUTLINE_ORTHOGONAL_NOTCH_MAX_LEG_M &&
          segmentLengthM(cur, nxt) <= CDN_OUTLINE_ORTHOGONAL_NOTCH_MAX_LEG_M;
        if (isShortOrthogonalCorner) removed = true;
        else next.push(cur);
      }
      if (!removed || next.length < 3) {
        open = next.length >= 3 ? next : open;
        break;
      }
      open = next;
    }
    return closeRingPoints(open);
  };

  if (geometry.type === 'Polygon') {
    return { ...geometry, coordinates: [stripRing(geometry.coordinates[0] as Position[])] };
  }
  return {
    ...geometry,
    coordinates: geometry.coordinates.map((polygon) => [stripRing(polygon[0] as Position[])]),
  };
}

/** Keep exterior rings only — CDN shapes are for map outlines, not hole topology. */
export function exteriorOnlyGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  if (geometry.type === 'Polygon') {
    const outer = geometry.coordinates[0];
    if (!outer) return geometry;
    return { type: 'Polygon', coordinates: [outer] };
  }

  return {
    type: 'MultiPolygon',
    coordinates: geometry.coordinates
      .map((polygon) => (polygon[0] ? [polygon[0]] : []))
      .filter((polygon) => polygon.length > 0),
  };
}

function normalizeMergedGeometry(geometry: MultiPolygon): Polygon | MultiPolygon {
  const exterior = exteriorOnlyGeometry(geometry);
  if (exterior.type === 'Polygon') return exterior;
  if (exterior.coordinates.length === 1) {
    return { type: 'Polygon', coordinates: exterior.coordinates[0]! };
  }
  return exterior;
}

/** Re-merge touching polygon shells after dissolve (drops spurious holes first). */
export function coalescePolygonParts(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const exterior = exteriorOnlyGeometry(geometry);
  if (exterior.type === 'Polygon') return exterior;
  if (exterior.coordinates.length === 1) {
    return { type: 'Polygon', coordinates: exterior.coordinates[0]! };
  }

  const features: Feature<Polygon>[] = exterior.coordinates.map((coords, index) => ({
    type: 'Feature',
    properties: { id: String(index) },
    geometry: { type: 'Polygon', coordinates: coords },
  }));

  if (features.length === 0) return exterior;

  const collection: FeatureCollection<Polygon> = {
    type: 'FeatureCollection',
    features,
  };

  try {
    const topology = geojsonToTopology({ parts: collection });
    const layer = topology.objects.parts as unknown as GeometryCollection | undefined;
    if (!layer || layer.type !== 'GeometryCollection') return unionExteriorParts(exterior);

    const objects = (layer.geometries as Array<{ type?: string }>).filter(
      (geometry) => geometry.type === 'Polygon' || geometry.type === 'MultiPolygon'
    );
    if (objects.length === 0) return unionExteriorParts(exterior);

    const merged = normalizeMergedGeometry(topoMerge(topology, objects as Parameters<typeof topoMerge>[1]));
    const coalesced = exteriorOnlyGeometry(merged);
    if (coalesced.type === 'Polygon' || coalesced.coordinates.length === 1) {
      return coalesced.type === 'Polygon'
        ? coalesced
        : { type: 'Polygon', coordinates: coalesced.coordinates[0]! };
    }
    return unionExteriorParts(coalesced);
  } catch {
    return unionExteriorParts(exterior);
  }
}

function unionExteriorParts(exterior: MultiPolygon): Polygon | MultiPolygon {
  const shells = exterior.coordinates.map((coords) => ({
    type: 'Polygon' as const,
    coordinates: coords,
  }));
  const merged = unionAll(shells);
  if (!merged) return exterior;
  return exteriorOnlyGeometry(merged);
}

export function optimizeCdnOutlineGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const stripped = stripDegenerateInteriorRings(geometry, CDN_OUTLINE_STRIP_DEGENERATE_OPTIONS);
  const coalesced = coalescePolygonParts(stripped);
  const despiked = stripAcuteOuterRingSpikes(coalesced);
  const denotched = stripOuterRingOrthogonalNotches(despiked);
  return exteriorOnlyGeometry(
    roundGeometry(denotched, GEO_PRECISION) as Polygon | MultiPolygon
  );
}
