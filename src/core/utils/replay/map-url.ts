/**
 * A map link is `map://` plus one token. The token is the whole link after
 * the slashes. Its first byte selects the replay codec; the rest is that
 * codec's payload.
 */

const MAP_PREFIX = 'map://';

export function toMapUrl(encoding: string): string {
  const code = encoding.trim();
  if (/^map:/i.test(code)) return code;
  const match = /^wsr([1-4])\.(.+)$/.exec(code);
  const codec = match?.[1];
  const payload = match?.[2];
  if (!codec || !payload) throw new Error('Replay playback encoding is invalid');
  const body = decodeBase64Url(payload);
  const bytes = new Uint8Array(body.length + 1);
  bytes[0] = Number(codec);
  bytes.set(body, 1);
  return `${MAP_PREFIX}${encodeBase64Url(bytes)}`;
}

export function replayEncodingFromMapUrl(value: string): string {
  const text = value.trim();
  if (!/^map:/i.test(text)) return text;
  const url = readMapUrl(text);
  if (url.hostname === 'replay') {
    const code = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!/^wsr[1-4]\./.test(code)) throw invalid();
    return code;
  }
  if (url.pathname !== '') throw invalid();
  const bytes = decodeToken(url.hostname);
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
  if (!/^[A-Za-z0-9_-]+$/.test(token)) throw invalid();
  try {
    return decodeBase64Url(token);
  } catch {
    throw invalid();
  }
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
