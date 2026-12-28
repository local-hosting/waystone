import {
  boundsFromLngLats,
  padBounds,
  type LngLatPoint,
} from '@local-hosting/waystone/core/bounds';
import type { Bounds } from '@local-hosting/waystone/core/types';
import { fitWorldBounds, type FitWorldMapElement } from './fit-world-bounds';

export type MapPointSpec = {
  name: string;
  lat: number;
  lng: number;
  color?: string;
  size?: number | string;
  opacity?: number;
};

export type MapPointSelectQuery = {
  name?: string;
  lat?: number;
  lng?: number;
};

export type FitMapToLngLatsOptions = {
  extraBounds?: Bounds | null;
  padding?: number;
  duration?: number;
  minPoints?: number;
};

function isFinitePoint(point: LngLatPoint): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng);
}

/** Read named lat/lng attributes from child `ws-point` elements. */
export function lngLatsFromMapPoints(element: HTMLElement): LngLatPoint[] {
  return [...element.querySelectorAll('ws-point')]
    .map((point) => ({
      lat: Number(point.getAttribute('lat')),
      lng: Number(point.getAttribute('lng')),
    }))
    .filter(isFinitePoint);
}

/** Replace child `ws-point` markers on a map element. */
export function setMapPoints(element: HTMLElement, places: MapPointSpec[]): void {
  for (const point of [...element.querySelectorAll('ws-point')]) point.remove();
  for (const place of places) {
    if (!isFinitePoint(place) || !place.name) continue;
    const point = document.createElement('ws-point');
    point.setAttribute('lat', String(place.lat));
    point.setAttribute('lng', String(place.lng));
    point.setAttribute('point-id', place.name);
    point.setAttribute('point-name', place.name);
    if (place.color) point.setAttribute('color', place.color);
    if (place.size !== undefined) point.setAttribute('size', String(place.size));
    if (place.opacity !== undefined) point.setAttribute('opacity', String(place.opacity));
    element.appendChild(point);
  }
}

/** Mark one child `ws-point` selected by name, or by coordinates when name is omitted. */
export function selectMapPoint(element: HTMLElement, query: MapPointSelectQuery): void {
  for (const point of element.querySelectorAll('ws-point')) {
    const sameName = Boolean(query.name) && (
      point.getAttribute('point-id') === query.name ||
      point.getAttribute('point-name') === query.name
    );
    const sameCoord = query.lat !== undefined &&
      query.lng !== undefined &&
      Number(point.getAttribute('lat')) === query.lat &&
      Number(point.getAttribute('lng')) === query.lng;
    const selected = query.name ? sameName : sameCoord;
    if (selected) point.setAttribute('selected', 'true');
    else point.removeAttribute('selected');
  }
}

/** Fit a map to points, optionally unioning extra bounds such as a country box. */
export function fitMapToLngLats(
  element: FitWorldMapElement,
  points: LngLatPoint[],
  options: FitMapToLngLatsOptions = {},
): void {
  const next = points.filter(isFinitePoint);
  if (options.extraBounds) {
    next.push(
      { lat: options.extraBounds[1], lng: options.extraBounds[0] },
      { lat: options.extraBounds[3], lng: options.extraBounds[2] },
    );
  }
  const minPoints = options.minPoints ?? 2;
  if (next.length < minPoints) return;
  const bounds = boundsFromLngLats(next);
  if (!bounds) return;
  fitWorldBounds(element, padBounds(bounds), {
    duration: options.duration ?? 0,
    padding: options.padding ?? 28,
  });
}
