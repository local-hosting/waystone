/**
 * ZIP → US state (lowercase abbr) via ZCTA centroid + state bounding boxes.
 */

import { cellToLatLng } from 'h3-js';

export type UsStateAbbr = string;

const US_STATE_BOUNDS: ReadonlyArray<
  readonly [abbr: UsStateAbbr, latMin: number, latMax: number, lngMin: number, lngMax: number]
> = [
  ['al', 30.2, 35.0, -88.5, -84.9], ['ak', 51.0, 71.5, -180.0, -129.0],
  ['az', 31.3, 37.0, -114.8, -109.0], ['ar', 33.0, 36.5, -94.6, -89.6],
  ['ca', 32.5, 42.1, -124.5, -114.1], ['co', 37.0, 41.0, -109.1, -102.0],
  ['ct', 40.9, 42.1, -73.7, -71.8], ['de', 38.4, 39.8, -75.8, -75.0],
  ['dc', 38.8, 39.0, -77.12, -76.91], ['fl', 24.5, 31.0, -87.6, -80.0],
  ['ga', 30.4, 35.0, -85.6, -80.7], ['hi', 18.9, 22.2, -160.3, -154.8],
  ['id', 42.0, 49.0, -117.2, -111.0], ['il', 37.0, 42.5, -91.5, -87.0],
  ['in', 37.8, 41.8, -88.1, -84.8], ['ia', 40.4, 43.5, -96.6, -90.1],
  ['ks', 37.0, 40.0, -102.1, -94.6], ['ky', 36.5, 39.2, -89.6, -81.9],
  ['la', 29.0, 33.0, -94.0, -89.0], ['me', 43.0, 47.5, -71.1, -66.9],
  ['md', 37.9, 39.7, -79.5, -75.0], ['ma', 41.2, 42.9, -73.5, -69.9],
  ['mi', 41.7, 48.0, -90.4, -82.4], ['mn', 43.5, 49.4, -97.2, -89.5],
  ['ms', 30.2, 35.0, -91.7, -88.1], ['mo', 36.0, 40.6, -95.8, -89.1],
  ['mt', 44.4, 49.0, -116.1, -104.0], ['ne', 40.0, 43.0, -104.1, -95.4],
  ['nv', 35.0, 42.0, -120.0, -114.0], ['nh', 42.7, 45.3, -72.6, -70.6],
  ['nj', 38.9, 41.4, -75.6, -73.9], ['nm', 31.3, 37.0, -109.1, -103.0],
  ['ny', 40.5, 45.0, -79.8, -71.8], ['nc', 33.8, 36.6, -84.3, -75.4],
  ['nd', 45.9, 49.0, -104.1, -96.5], ['oh', 38.4, 42.0, -84.8, -80.5],
  ['ok', 33.6, 37.0, -103.0, -94.4], ['or', 42.0, 46.3, -124.6, -116.5],
  ['pa', 39.7, 42.3, -80.6, -74.7], ['ri', 41.1, 42.0, -71.9, -71.1],
  ['sc', 32.0, 35.2, -83.4, -78.5], ['sd', 42.5, 46.0, -104.1, -96.4],
  ['tn', 35.0, 36.7, -90.3, -81.6], ['tx', 25.8, 36.5, -106.6, -93.5],
  ['ut', 37.0, 42.0, -114.0, -109.0], ['vt', 42.7, 45.0, -73.4, -71.5],
  ['va', 36.5, 39.5, -83.7, -75.2], ['wa', 45.5, 49.0, -124.8, -116.9],
  ['wv', 37.2, 40.6, -82.8, -77.7], ['wi', 42.5, 47.1, -92.9, -86.8],
  ['wy', 41.0, 45.0, -111.1, -104.0],
];

export function stateAbbrFromLatLng(lat: number, lng: number): UsStateAbbr | null {
  for (const [abbr, latMin, latMax, lngMin, lngMax] of US_STATE_BOUNDS) {
    if (lat >= latMin && lat <= latMax && lng >= lngMin && lng <= lngMax) return abbr;
  }
  return null;
}

export function stateAbbrFromH3Cell(h3Cell: string): UsStateAbbr | null {
  const [lat, lng] = cellToLatLng(h3Cell);
  return stateAbbrFromLatLng(lat, lng);
}

export function stateAbbrForZip(zip: string, zipToH5: Record<string, string>): UsStateAbbr | null {
  const h5 = zipToH5[zip];
  if (!h5) return null;
  return stateAbbrFromH3Cell(h5);
}

export function buildZipToStateMap(zips: Iterable<string>, zipToH5: Record<string, string>): Record<string, UsStateAbbr> {
  const out: Record<string, UsStateAbbr> = {};
  for (const zip of zips) {
    const st = stateAbbrForZip(zip, zipToH5);
    if (st) out[zip] = st;
  }
  return out;
}

export const US_STATE_ABBRS: UsStateAbbr[] = US_STATE_BOUNDS.map(([abbr]) => abbr);
