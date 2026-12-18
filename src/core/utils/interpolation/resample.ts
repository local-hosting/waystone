import type { Polyline } from '../../types';
import { interpolateMeters } from './along';
import { EARTH_RADIUS_METERS, DEGREES_TO_RADIANS } from '../../constants';

/**
 * Resample a polyline at regular distance intervals
 * Curried function for functional composition
 *
 * @param interval - Distance between points in meters
 * @returns Function that takes polyline and returns resampled polyline
 *
 * @example
 * ```typescript
 * const polyline = [[40.7000, -74.0100], [40.7100, -74.0000], [40.7200, -73.9900]];
 * const resampled = resample(1000)(polyline); // Point every 1km
 * ```
 */
export function resample(interval: number) {
  return (polyline: Polyline): Polyline => {
    if (polyline.length < 2) {
      return polyline;
    }

    const result: Polyline = [polyline[0]];
    let accumulatedDistance = 0;
    let targetDistance = interval;

    for (let i = 0; i < polyline.length - 1; i++) {
      const start = polyline[i];
      const end = polyline[i + 1];

      // Calculate segment length
      const [lat1, lon1] = start;
      const [lat2, lon2] = end;
      const lat1Rad = lat1 * DEGREES_TO_RADIANS;
      const lat2Rad = lat2 * DEGREES_TO_RADIANS;
      const dLat = (lat2 - lat1) * DEGREES_TO_RADIANS;
      const dLon = (lon2 - lon1) * DEGREES_TO_RADIANS;

      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const segmentLength = EARTH_RADIUS_METERS * c;

      // Add points along this segment
      while (accumulatedDistance + segmentLength >= targetDistance) {
        const distanceInSegment = targetDistance - accumulatedDistance;
        const point = interpolateMeters(distanceInSegment)(start)(end);
        result.push(point);
        targetDistance += interval;
      }

      accumulatedDistance += segmentLength;
    }

    // Add the last point if not already added
    const lastPoint = polyline[polyline.length - 1];
    if (
      result.length === 0 ||
      result[result.length - 1][0] !== lastPoint[0] ||
      result[result.length - 1][1] !== lastPoint[1]
    ) {
      result.push(lastPoint);
    }

    return result;
  };
}

/**
 * Sample GeoJSON [longitude, latitude] positions along a line at a fixed spacing.
 * Includes the first and last positions. Spacing is geodesic meters.
 */
export function pointsAlongLine(
  line: readonly [number, number][],
  spacingMeters: number,
): [number, number][] {
  const start = line[0];
  if (!start) return [];
  if (line.length === 1 || !Number.isFinite(spacingMeters) || spacingMeters <= 0) {
    return line.map((position) => [position[0], position[1]]);
  }

  const points: [number, number][] = [[start[0], start[1]]];
  let traveled = 0;
  let nextAt = spacingMeters;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    const length = geodesicMeters(origin, dest);
    if (length <= 0) continue;
    while (traveled + length >= nextAt - 1e-6) {
      const t = (nextAt - traveled) / length;
      points.push([
        origin[0] + (dest[0] - origin[0]) * t,
        origin[1] + (dest[1] - origin[1]) * t,
      ]);
      nextAt += spacingMeters;
    }
    traveled += length;
  }

  const end = line[line.length - 1];
  const last = points[points.length - 1];
  if (end && (!last || last[0] !== end[0] || last[1] !== end[1])) {
    points.push([end[0], end[1]]);
  }
  return points;
}

/** Position at a fraction of a GeoJSON [longitude, latitude] line, measured by distance. */
export function pointAlongLine(
  line: readonly [number, number][],
  fraction: number,
): [number, number] | null {
  const start = line[0];
  if (!start) return null;
  const end = line[line.length - 1];
  if (!end || line.length === 1) return [start[0], start[1]];
  const clamped = Math.min(1, Math.max(0, fraction));
  if (clamped === 0) return [start[0], start[1]];
  if (clamped === 1) return [end[0], end[1]];

  let total = 0;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    total += geodesicMeters(origin, dest);
  }
  let remaining = total * clamped;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    const length = geodesicMeters(origin, dest);
    if (length <= 0) continue;
    if (remaining <= length) {
      const t = remaining / length;
      return [origin[0] + (dest[0] - origin[0]) * t, origin[1] + (dest[1] - origin[1]) * t];
    }
    remaining -= length;
  }
  return [end[0], end[1]];
}

/** Coordinates from the start of a GeoJSON line through the point at this distance fraction. */
export function sliceAlongLine(
  line: readonly [number, number][],
  fraction: number,
): [number, number][] {
  const start = line[0];
  if (!start) return [];
  const end = line[line.length - 1];
  if (!end || line.length === 1) return [[start[0], start[1]]];
  const clamped = Math.min(1, Math.max(0, fraction));
  if (clamped === 0) return [[start[0], start[1]]];
  if (clamped === 1) return line.map((position) => [position[0], position[1]]);

  let total = 0;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    total += geodesicMeters(origin, dest);
  }

  const slice: [number, number][] = [[start[0], start[1]]];
  let remaining = total * clamped;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    const length = geodesicMeters(origin, dest);
    if (length <= 0) continue;
    if (remaining <= length) {
      const t = remaining / length;
      slice.push([
        origin[0] + (dest[0] - origin[0]) * t,
        origin[1] + (dest[1] - origin[1]) * t,
      ]);
      return slice;
    }
    remaining -= length;
    slice.push([dest[0], dest[1]]);
  }
  return slice;
}

/** Compass bearing of the segment that contains this fraction. Degrees clockwise from north. */
export function headingAlongLine(line: readonly [number, number][], fraction: number): number {
  const start = line[0];
  const end = line[line.length - 1];
  if (!start || !end || line.length < 2) return 0;
  const clamped = Math.min(1, Math.max(0, fraction));
  let total = 0;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    total += geodesicMeters(origin, dest);
  }
  let remaining = total * clamped;
  for (let index = 0; index < line.length - 1; index += 1) {
    const origin = line[index];
    const dest = line[index + 1];
    if (!origin || !dest) continue;
    const length = geodesicMeters(origin, dest);
    if (length <= 0) continue;
    if (remaining <= length || index === line.length - 2) return bearingDegrees(origin, dest);
    remaining -= length;
  }
  return 0;
}

function bearingDegrees(from: readonly [number, number], to: readonly [number, number]): number {
  const east = to[0] - from[0];
  const north = to[1] - from[1];
  if (Math.hypot(east, north) < 1e-8) return 0;
  return (Math.atan2(east, north) * 180) / Math.PI;
}

/** Geodesic length of a GeoJSON [longitude, latitude] line, in meters. */
export function polylineLengthMeters(line: readonly [number, number][]): number {
  let total = 0;
  for (let index = 1; index < line.length; index += 1) {
    const origin = line[index - 1];
    const dest = line[index];
    if (!origin || !dest) continue;
    total += geodesicMeters(origin, dest);
  }
  return total;
}

export function geodesicMeters(from: readonly [number, number], to: readonly [number, number]): number {
  const lat1 = from[1] * DEGREES_TO_RADIANS;
  const lat2 = to[1] * DEGREES_TO_RADIANS;
  const dLat = (to[1] - from[1]) * DEGREES_TO_RADIANS;
  const dLng = (to[0] - from[0]) * DEGREES_TO_RADIANS;
  const chord = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
}
