/**
 * A map link is `map://<region>.<country>/<token>`, as in `map://ny.us/…`.
 * The country is a domain country code such as `us` or `ca`.
 * Places without a local region keep a continent host (`na`, `eu`, …) and an H3 cell.
 * The token's first byte selects the replay codec.
 * Older links `map://<country>/<region>/<token>`, `map://<cell>/<token>`,
 * and `map://<continent>.<cell>/<token>` still open.
 */

import type { MapReplayFrame } from '../../types/replay';
import { outerMapScopeCell } from './map-scope';
import { hasRegion, regionForFrames } from './region-table';

const MAP_PREFIX = 'map://';
const CONTINENT_MARK = /^(af|as|eu|na|oc|sa)$/;

export type MapUrlEncoding = {
  code: string;
  scope: string | null;
  /** Country-code label when the host is a region domain such as `ny.us`. */
  country: string | null;
  region: string | null;
};

export function toMapUrl(encoding: string, frames: readonly MapReplayFrame[] = []): string {
  const code = encoding.trim();
  if (/^map:/i.test(code)) return code;
  const token = mapToken(code);
  const scope = outerMapScopeCell(frames);
  const place = regionForFrames(frames);
  if (place) return `${MAP_PREFIX}${place.code}.${place.country}/${token}`;
  const mark = continentMark(frames);
  if (!scope) return `${MAP_PREFIX}${token}`;
  return mark ? `${MAP_PREFIX}${mark}/${scope}/${token}` : `${MAP_PREFIX}${scope}/${token}`;
}

export function isMapReplayUrl(value: string): boolean {
  const text = value.trim();
  if (!/^map:\/\//i.test(text)) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'map:') return false;
    if (url.hostname === 'replay') return /^\/wsr[1-4]\./.test(url.pathname);
    if (url.pathname === '') return isToken(url.hostname);
    return readLocated(url) !== null;
  } catch {
    return false;
  }
}

export function replayEncodingFromMapUrl(value: string): MapUrlEncoding {
  const text = value.trim();
  if (!/^map:/i.test(text)) return { code: text, scope: null, country: null, region: null };
  const url = readMapUrl(text);
  if (url.hostname === 'replay') {
    const code = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!/^wsr[1-4]\./.test(code)) throw invalid();
    return { code, scope: null, country: null, region: null };
  }
  if (url.pathname === '') return { code: codecFromToken(url.hostname), scope: null, country: null, region: null };
  const located = readLocated(url);
  if (!located) throw invalid();
  return {
    code: codecFromToken(located.token),
    scope: located.cell,
    country: located.country,
    region: located.region,
  };
}

function readLocated(url: URL): { cell: string | null; country: string | null; region: string | null; token: string } | null {
  const segments = url.pathname.split('/').filter((part) => part.length > 0);
  if (segments.length === 2) {
    const [middle, token] = segments;
    if (middle && token && isToken(token)) {
      const code = middle.toLowerCase();
      if (hasRegion(url.hostname, code)) {
        return { cell: null, country: url.hostname, region: code, token };
      }
      if (CONTINENT_MARK.test(url.hostname) && isCell(middle)) {
        return { cell: middle, country: null, region: null, token };
      }
    }
  }
  const token = segments.length === 1 ? segments[0] : null;
  if (!token || !isToken(token)) return null;
  const domain = domainRegion(url.hostname);
  if (domain) return { cell: null, country: domain.country, region: domain.code, token };
  const dotted = dottedCell(url.hostname);
  if (dotted) return { cell: dotted, country: null, region: null, token };
  if (isCell(url.hostname)) return { cell: url.hostname, country: null, region: null, token };
  return null;
}

function domainRegion(hostname: string): { country: string; code: string } | null {
  const dot = hostname.lastIndexOf('.');
  if (dot <= 0) return null;
  const code = hostname.slice(0, dot);
  const country = hostname.slice(dot + 1);
  if (code.includes('.') || !hasRegion(country, code)) return null;
  return { country, code };
}

function dottedCell(hostname: string): string | null {
  const dot = hostname.indexOf('.');
  if (dot === -1) return null;
  const mark = hostname.slice(0, dot);
  const cell = hostname.slice(dot + 1);
  if (!CONTINENT_MARK.test(mark) || !isCell(cell)) return null;
  return cell;
}

function continentMark(frames: readonly MapReplayFrame[]): string | null {
  const center = frames[0]?.camera.center;
  if (!center) return null;
  return continentOf(center[0], center[1]);
}

/** Rough continent of a camera center, for the address bar. */
function continentOf(lng: number, lat: number): string {
  if (lng < -25) return lat >= 12 ? 'na' : 'sa';
  if (lat <= -10 && lng >= 110) return 'oc';
  if (lat >= 36 && lng < 40) return 'eu';
  if (lng > -20 && lng < 52 && lat < 37 && !(lng > 34 && lat > 12)) return 'af';
  return 'as';
}

function readCell(hostname: string): string | null {
  const dot = hostname.indexOf('.');
  if (dot === -1) return isCell(hostname) ? hostname : null;
  const mark = hostname.slice(0, dot);
  const cell = hostname.slice(dot + 1);
  if (!CONTINENT_MARK.test(mark) || !isCell(cell)) return null;
  return cell;
}

function mapToken(encoding: string): string {
  const match = /^wsr([1-4])\.(.+)$/.exec(encoding);
  const codec = match?.[1];
  const payload = match?.[2];
  if (!codec || !payload) throw invalid();
  const body = decodeBase64Url(payload);
  const bytes = new Uint8Array(body.length + 1);
  bytes[0] = Number(codec);
  bytes.set(body, 1);
  return encodeBase64Url(bytes);
}

function codecFromToken(token: string): string {
  const bytes = decodeToken(token);
  const codec = bytes[0];
  if (bytes.length < 2 || codec === undefined || codec < 1 || codec > 4) throw invalid();
  return `wsr${codec}.${encodeBase64Url(bytes.subarray(1))}`;
}

function readMapUrl(text: string): URL {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw invalid();
  }
  if (url.protocol !== 'map:') throw invalid();
  return url;
}

function decodeToken(token: string): Uint8Array {
  if (!isToken(token)) throw invalid();
  try {
    return decodeBase64Url(token);
  } catch {
    throw invalid();
  }
}

function isCell(value: string): boolean {
  return /^[0-9a-f]+$/i.test(value);
}

function isToken(value: string): boolean {
  return /^[A-Za-z0-9_-]+$/.test(value);
}

function invalid(): Error {
  return new Error('Replay playback encoding is invalid');
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
