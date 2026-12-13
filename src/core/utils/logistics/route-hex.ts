/**
 * A pointy hexagon mark for a route.
 * The white circle is always the same size. A longer route draws a larger hex inside it.
 * The same seed always draws the same mark.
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
const SPAN_MIN_KM = 180;
const SPAN_MAX_KM = 650;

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

export function routeHexSvg(mark: RouteHex): string {
  const light = mixHexColors(mark.color, '#ffffff', 0.5);
  const radius = hexRadius(mark.size);
  const ring = `<circle cx="${CENTER}" cy="${CENTER}" r="${RING}" fill="#ffffff"/>`;
  const body = polygon(hexPoints(radius), mark.color);
  const band = polygon(bandPoints(mark.turn, mark.band, radius), light);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CIRCLE_PX}" height="${CIRCLE_PX}" viewBox="0 0 ${VIEW} ${VIEW}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ring}${body}${band}</svg>`;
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

function hexPoints(radius: number): [number, number][] {
  return Array.from({ length: 6 }, (_, index) => vertex(index, radius));
}

function bandPoints(turn: number, band: number, radius: number): [number, number][] {
  const points: [number, number][] = [[CENTER, CENTER]];
  for (let step = 0; step <= band; step += 1) points.push(vertex(turn + step, radius));
  return points;
}

function vertex(index: number, radius: number): [number, number] {
  const angle = (Math.PI / 3) * index - Math.PI / 2;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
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
