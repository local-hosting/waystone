/**
 * A replay link as a map URL. The path is the compact wsr encoding.
 * map://replay/wsr4.… decodes to the same track as the bare encoding.
 */

const MAP_REPLAY_URL_PREFIX = 'map://replay/';

export function toMapUrl(encoding: string): string {
  const code = encoding.trim();
  if (/^map:/i.test(code)) return code;
  return `${MAP_REPLAY_URL_PREFIX}${code}`;
}

export function replayEncodingFromMapUrl(value: string): string {
  const text = value.trim();
  if (!/^map:/i.test(text)) return text;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new Error('Replay playback encoding is invalid');
  }
  const code = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  if (url.protocol !== 'map:' || url.hostname !== 'replay' || !/^wsr\d+\./.test(code)) {
    throw new Error('Replay playback encoding is invalid');
  }
  return code;
}
