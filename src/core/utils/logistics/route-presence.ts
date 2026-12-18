/**
 * Where a traveler is on a leg.
 * Each stop along the road is a visit. The span between stops is transit.
 */

import { pointsAlongLine, polylineLengthMeters } from '../interpolation/resample';
import { geotypeForStop } from './stop-geotype';

/** Distance between the dots drawn along a road. */
export const ROUTE_STOP_SPACING_METERS = 40_000;

/** How close the traveler must be to a stop to count as visiting it. */
export const ROUTE_STOP_VISIT_METERS = 8_000;

export type RouteStop = {
  name: string;
  at: [number, number];
  /** Fraction of the course length, from 0 to 1. */
  along?: number;
  /** Geotype slug for this stop. */
  geotype?: string;
  /** Mapbox Maki icon name for that geotype. */
  maki?: string;
};

export type RouteLeg = {
  from: RouteStop;
  to: RouteStop;
  /** Stops in order, including the two ends. */
  stops?: readonly RouteStop[];
  /** Half-width of a visit, as a fraction of the course. */
  visit?: number;
};

export type RoutePresence =
  | { mode: 'visiting'; place: RouteStop }
  | { mode: 'transit'; from: RouteStop; to: RouteStop; progress: number };

export type RoutePresenceListener = (presence: RoutePresence) => void;

export type RoutePresenceHandle = {
  read: () => RoutePresence | null;
  /** Place the traveler on this leg. Near a stop is a visit; the span between is transit. */
  follow: (leg: RouteLeg, progress: number) => RoutePresence;
  subscribe: (listener: RoutePresenceListener) => () => void;
};

export function presenceAlong(leg: RouteLeg, progress: number): RoutePresence {
  const clamped = Math.min(1, Math.max(0, progress));
  const stops = courseStops(leg);
  const visit = leg.visit ?? 0;
  const here = nearestVisit(stops, clamped, visit);
  if (here) return { mode: 'visiting', place: here };
  const next = Math.max(1, stops.findIndex((stop) => stopFraction(stop) > clamped));
  const from = stops[next - 1] ?? stops[0];
  const to = stops[next] ?? stops[stops.length - 1];
  return { mode: 'transit', from: from ?? leg.from, to: to ?? leg.to, progress: clamped };
}

/** The dots along a road: the named ends, and a stop every spacing between them. */
export function stopsAlongLine(
  line: readonly [number, number][],
  ends: { from: string; to: string },
  spacingMeters = ROUTE_STOP_SPACING_METERS,
): RouteLeg {
  const points = pointsAlongLine(line, spacingMeters);
  const total = polylineLengthMeters(line);
  const stops = points.map((at, index) => {
    const geotype = geotypeForStop(index, points.length);
    return {
      name: stopName(ends, geotype.label, index, points.length),
      at,
      along: index === points.length - 1 || !(total > 0) ? 1 : Math.min(1, (index * spacingMeters) / total),
      geotype: geotype.slug,
      maki: geotype.maki,
    };
  });
  const from = stops[0] ?? { name: ends.from, at: line[0] ?? [0, 0], along: 0 };
  const to = stops[stops.length - 1] ?? from;
  if (stops.length === 1) from.along = 0;
  return {
    from,
    to,
    stops,
    visit: total > 0 ? ROUTE_STOP_VISIT_METERS / total : 0,
  };
}

function stopName(ends: { from: string; to: string }, typeLabel: string, index: number, count: number): string {
  if (index === 0) return ends.from;
  if (index === count - 1) return ends.to;
  return typeLabel;
}

function courseStops(leg: RouteLeg): RouteStop[] {
  const listed = leg.stops;
  if (listed && listed.length >= 2) {
    return listed.map((stop, index) => ({
      ...stop,
      along: stopFraction(stop, index, listed.length),
    }));
  }
  return [
    { ...leg.from, along: leg.from.along ?? 0 },
    { ...leg.to, along: leg.to.along ?? 1 },
  ];
}

function stopFraction(stop: RouteStop, index = 0, count = 1): number {
  if (typeof stop.along === 'number') return stop.along;
  if (index === 0) return 0;
  if (index === count - 1) return 1;
  return count > 1 ? index / (count - 1) : 0;
}

function nearestVisit(stops: readonly RouteStop[], progress: number, visit: number): RouteStop | null {
  let best: RouteStop | null = null;
  let bestDistance = Infinity;
  for (let index = 0; index < stops.length; index += 1) {
    const stop = stops[index];
    if (!stop) continue;
    const along = stopFraction(stop, index, stops.length);
    const previous = index === 0 ? along : stopFraction(stops[index - 1] ?? stop, index - 1, stops.length);
    const nextStop = stops[index + 1];
    const next = nextStop ? stopFraction(nextStop, index + 1, stops.length) : along;
    const back = index === 0 ? visit : (along - previous) / 2;
    const fore = index === stops.length - 1 ? visit : (next - along) / 2;
    const reachBack = Math.min(visit, Math.max(0, back));
    const reachFore = Math.min(visit, Math.max(0, fore));
    if (progress < along - reachBack - 1e-9 || progress > along + reachFore + 1e-9) continue;
    const distance = Math.abs(progress - along);
    if (distance < bestDistance) {
      best = stop;
      bestDistance = distance;
    }
  }
  return best;
}

export function createRoutePresence(): RoutePresenceHandle {
  let presence: RoutePresence | null = null;
  const listeners = new Set<RoutePresenceListener>();

  function publish(next: RoutePresence): RoutePresence {
    if (samePresence(presence, next)) return presence ?? next;
    presence = next;
    for (const listener of listeners) listener(next);
    return next;
  }

  return {
    read: () => (presence ? copyPresence(presence) : null),
    follow(leg, progress) {
      return publish(presenceAlong(leg, progress));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const presences = new WeakMap<object, RoutePresenceHandle>();

/** The presence that belongs to this map. A second map gets its own. */
export function routePresenceFor(owner: object): RoutePresenceHandle {
  const existing = presences.get(owner);
  if (existing) return existing;
  const handle = createRoutePresence();
  presences.set(owner, handle);
  return handle;
}

function samePresence(current: RoutePresence | null, next: RoutePresence): boolean {
  if (!current || current.mode !== next.mode) return false;
  if (current.mode === 'visiting' && next.mode === 'visiting') {
    return current.place.name === next.place.name;
  }
  if (current.mode === 'transit' && next.mode === 'transit') {
    return (
      current.from.name === next.from.name &&
      current.to.name === next.to.name &&
      Math.abs(current.progress - next.progress) < 1e-6
    );
  }
  return false;
}

function copyPresence(presence: RoutePresence): RoutePresence {
  if (presence.mode === 'visiting') {
    return { mode: 'visiting', place: { ...presence.place, at: [...presence.place.at] } };
  }
  return {
    mode: 'transit',
    from: { ...presence.from, at: [...presence.from.at] },
    to: { ...presence.to, at: [...presence.to.at] },
    progress: presence.progress,
  };
}
