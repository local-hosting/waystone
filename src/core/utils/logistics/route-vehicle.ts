/**
 * One person moving along a path at their traveler's speed.
 * Progress follows story time. The map clock rate speeds the vehicle up or slows it down.
 */

import { headingAlongLine, pointAlongLine, polylineLengthMeters } from '../interpolation/resample';
import type { Traveler } from './traveler';

export type RouteVehiclePlace = {
  progress: number;
  position: [number, number];
  bearing: number;
  done: boolean;
  /** Story time already spent on this trip, capped at the trip length. */
  elapsedMs: number;
};

export type RouteVehicle = {
  traveler: Traveler;
  marker: string;
  pathMeters: number;
  /** Pace for this path. A drive time replaces the traveler's average. */
  kilometersPerHour: number;
  metersPerSecond: number;
  start: (nowMs: number) => void;
  place: (nowMs: number) => RouteVehiclePlace;
};

export type RouteVehicleOptions = {
  /** Cover the path in this time. Used when a road router supplies the drive duration. */
  durationMs?: number;
  /**
   * Playback rate from the map clock.
   * 5 finishes the drive in one fifth of the time. Read on each frame so a change applies immediately.
   */
  rate?: () => number;
};

export function createRouteVehicle(
  traveler: Traveler,
  path: readonly [number, number][],
  options: RouteVehicleOptions = {},
): RouteVehicle {
  const pathMeters = polylineLengthMeters(path);
  const origin = path[0] ?? [0, 0];
  const driveMs = options.durationMs != null && options.durationMs > 0 ? options.durationMs : 0;
  const timed = driveMs > 0 && pathMeters > 0;
  const metersPerSecond = timed ? pathMeters / (driveMs / 1000) : traveler.metersPerSecond;
  const kilometersPerHour = metersPerSecond * 3.6;
  const tripMs = timed ? driveMs : pathMeters > 0 ? (pathMeters / metersPerSecond) * 1000 : 0;
  let startedAt: number | null = null;
  let lastReal: number | null = null;
  let storyMs = 0;

  function playbackRate(): number {
    const value = options.rate?.() ?? 1;
    if (!Number.isFinite(value) || value < 0) return 1;
    return value;
  }

  return {
    traveler,
    marker: traveler.marker,
    pathMeters,
    kilometersPerHour,
    metersPerSecond,
    start(nowMs: number) {
      startedAt = nowMs;
      lastReal = nowMs;
      storyMs = 0;
    },
    place(nowMs: number): RouteVehiclePlace {
      if (startedAt == null) {
        return {
          progress: 0,
          position: origin,
          bearing: headingAlongLine(path, 0),
          done: false,
          elapsedMs: 0,
        };
      }
      const dt = Math.max(0, nowMs - (lastReal ?? nowMs));
      lastReal = nowMs;
      if (tripMs > 0) storyMs = Math.min(tripMs, storyMs + dt * playbackRate());
      const progress = tripMs > 0 ? storyMs / tripMs : 1;
      return {
        progress,
        position: pointAlongLine(path, progress) ?? origin,
        bearing: headingAlongLine(path, progress),
        done: progress >= 1,
        elapsedMs: storyMs,
      };
    },
  };
}

