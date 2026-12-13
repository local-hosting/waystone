/**
 * A pointy hexagon mark for a route.
 * The white circle is always the same size, with a white ring inside it.
 * One point draws one hex. More points draw smaller hexes so that ring stays.
 */

import { mixHexColors } from '../color/index';

const VIEW = 36;
const CENTER = VIEW / 2;
const RING = 17;
const CIRCLE_PX = 22;
const HEX_MIN = 8;
const HEX_MAX = 12.5;
const SIZE_MIN = 11;
const SIZE_MAX = 22;
/** Largest `RouteHex.size`. A lone place uses it so it fills the ring like a route cluster. */
export const ROUTE_HEX_SIZE_MAX = SIZE_MAX;
const SPAN_MIN_KM = 180;
const SPAN_MAX_KM = 650;
/** Hexes overlap shared edges so the cluster has no white gaps. */
const CLUSTER_OVERLAP = 1.08;
const MAX_POINTS = 19;
const AXIAL_NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export type RouteHexOptions = {
  /** Route color. A missing or invalid value is generated from the seed. */
  color?: string;
  /** Path length in kilometers. Longer routes draw a larger hex. */
  spanKm?: number;
};

export type RouteHex = {
  color: string;
  size: number;
  /** Light band width in sixths of the hex, from 1 to 3. */
  band: number;
  /** Point where the light band starts, 0–5. */
  turn: number;
};

export function routeHex(seed: string, options: RouteHexOptions = {}): RouteHex {
  const hash = fnv1a(seed);
  const given = canonicalColor(options.color);
  return {
    color: given ?? colorFromHash(hash),
    size: sizeForRoute(hash, options.spanKm),
    band: (hash % 3) + 1,
    turn: (hash >>> 4) % 6,
  };
}

/** `points` is how many stops the map URL holds. One stop keeps the single hex. */
export function routeHexSvg(mark: RouteHex, points = 1, plate = '#ffffff'): string {
  const count = pointCount(points);
  const light = mixHexColors(mark.color, plate, 0.5);
  const ring = `<circle cx="${CENTER}" cy="${CENTER}" r="${RING}" fill="${plate}"/>`;
  const cells = count === 1
    ? [{ x: CENTER, y: CENTER, radius: hexRadius(mark.size) }]
    : placeHexes(count);
  const shapes = cells.map((cell, index) => hexShape(mark, light, cell.x, cell.y, cell.radius, index)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CIRCLE_PX}" height="${CIRCLE_PX}" viewBox="0 0 ${VIEW} ${VIEW}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ring}${shapes}</svg>`;
}

function sizeForRoute(hash: number, spanKm: number | undefined): number {
  if (spanKm != null && Number.isFinite(spanKm) && spanKm > 0) {
    const t = Math.min(1, Math.max(0, (spanKm - SPAN_MIN_KM) / (SPAN_MAX_KM - SPAN_MIN_KM)));
    return Math.round(SIZE_MIN + t * (SIZE_MAX - SIZE_MIN));
  }
  return SIZE_MIN + (hash % 6) * 2;
}

function colorFromHash(hash: number): string {
  return hslToHex((hash >>> 8) % 360, 0.62, 0.4);
}

function canonicalColor(value: string | undefined): string | null {
  if (!value) return null;
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const hex = match[1];
  const full = hex.length === 3 ? hex.replace(/./g, (channel) => channel + channel) : hex;
  return `#${full.toLowerCase()}`;
}

function hexRadius(size: number): number {
  const t = Math.min(1, Math.max(0, (size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)));
  return HEX_MIN + t * (HEX_MAX - HEX_MIN);
}

function pointCount(points: number): number {
  if (!Number.isFinite(points)) return 1;
  const count = Math.floor(points);
  if (count < 1) return 1;
  return Math.min(count, MAX_POINTS);
}

function hexShape(mark: RouteHex, light: string, cx: number, cy: number, radius: number, index: number): string {
  const body = polygon(hexPoints(radius, cx, cy), mark.color);
  const band = polygon(bandPoints((mark.turn + index) % 6, mark.band, radius, cx, cy), light);
  return `${body}${band}`;
}

function placeHexes(count: number): { x: number; y: number; radius: number }[] {
  const raw = spiral(count).map(([q, r]) => ({
    x: Math.sqrt(3) * (q + r / 2),
    y: 1.5 * r,
  }));
  const originX = raw.reduce((sum, cell) => sum + cell.x, 0) / raw.length;
  const originY = raw.reduce((sum, cell) => sum + cell.y, 0) / raw.length;
  const reach = raw.reduce((max, cell) => Math.max(max, Math.hypot(cell.x - originX, cell.y - originY)), 0);
  // Raw circumradius is 1. Overlap pushes each vertex to CLUSTER_OVERLAP.
  // Scale so the farthest vertex stays on the largest single hex.
  const scale = HEX_MAX / (reach + CLUSTER_OVERLAP);
  const radius = scale * CLUSTER_OVERLAP;
  return raw.map((cell) => ({
    x: CENTER + (cell.x - originX) * scale,
    y: CENTER + (cell.y - originY) * scale,
    radius,
  }));
}

function spiral(count: number): [number, number][] {
  const cells: [number, number][] = [[0, 0]];
  let ring = 1;
  while (cells.length < count) {
    let q = AXIAL_NEIGHBORS[4][0] * ring;
    let r = AXIAL_NEIGHBORS[4][1] * ring;
    for (let side = 0; side < 6; side += 1) {
      for (let step = 0; step < ring; step += 1) {
        cells.push([q, r]);
        if (cells.length >= count) return cells;
        q += AXIAL_NEIGHBORS[side][0];
        r += AXIAL_NEIGHBORS[side][1];
      }
    }
    ring += 1;
  }
  return cells;
}

function hexPoints(radius: number, cx = CENTER, cy = CENTER): [number, number][] {
  return Array.from({ length: 6 }, (_, index) => vertex(index, radius, cx, cy));
}

function bandPoints(turn: number, band: number, radius: number, cx = CENTER, cy = CENTER): [number, number][] {
  const points: [number, number][] = [[cx, cy]];
  for (let step = 0; step <= band; step += 1) points.push(vertex(turn + step, radius, cx, cy));
  return points;
}

function vertex(index: number, radius: number, cx = CENTER, cy = CENTER): [number, number] {
  const angle = (Math.PI / 3) * index - Math.PI / 2;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function polygon(points: readonly [number, number][], fill: string): string {
  const encoded = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  return `<polygon points="${encoded}" fill="${fill}"/>`;
}

function fnv1a(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const h = ((hue % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs((h / 60) % 2 - 1));
  const match = lightness - chroma / 2;
  const [r, g, b] =
    h < 60 ? [chroma, x, 0]
    : h < 120 ? [x, chroma, 0]
    : h < 180 ? [0, chroma, x]
    : h < 240 ? [0, x, chroma]
    : h < 300 ? [x, 0, chroma]
    : [chroma, 0, x];
  const channel = (n: number) => Math.round((n + match) * 255).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}
