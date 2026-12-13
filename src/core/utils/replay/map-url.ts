/**
 * A map link is `map://<cell>/<token>`. The cell is the compact outer H3
 * scope. The token's first byte selects the replay codec.
 */

import type { MapReplayFrame } from '../../types/replay';
import { outerMapScopeCell } from './map-scope';

const MAP_PREFIX = 'map://';

export type MapUrlEncoding = {
  code: string;
  scope: string | null;
};

export function toMapUrl(encoding: string, frames: readonly MapReplayFrame[] = []): string {
  const code = encoding.trim();
  if (/^map:/i.test(code)) return code;
  const token = mapToken(code);
  const scope = outerMapScopeCell(frames);
  return scope ? `${MAP_PREFIX}${scope}/${token}` : `${MAP_PREFIX}${token}`;
}

export function isMapReplayUrl(value: string): boolean {
  const text = value.trim();
  if (!/^map:\/\//i.test(text)) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'map:') return false;
    if (url.hostname === 'replay') return /^\/wsr[1-4]\./.test(url.pathname);
    if (url.pathname === '') return isToken(url.hostname);
    return isCell(url.hostname) && isToken(url.pathname.replace(/^\/+/, ''));
  } catch {
    return false;
  }
}

export function replayEncodingFromMapUrl(value: string): MapUrlEncoding {
  const text = value.trim();
  if (!/^map:/i.test(text)) return { code: text, scope: null };
  const url = readMapUrl(text);
  if (url.hostname === 'replay') {
    const code = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!/^wsr[1-4]\./.test(code)) throw invalid();
    return { code, scope: null };
  }
  if (url.pathname === '') return { code: codecFromToken(url.hostname), scope: null };
  if (!isCell(url.hostname)) throw invalid();
  const token = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  return { code: codecFromToken(token), scope: url.hostname };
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
