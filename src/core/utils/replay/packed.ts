import type { MapReplayFrame, MapReplayTrack } from '../../types/replay';
import { MAP_REPLAY_PACKED_PREFIX, MAP_REPLAY_TRACK_VERSION } from '../../types/replay';

const PACKED_VERSION = 1;
const LNG_SCALE = 1e5;
const ZOOM_SCALE = 1e3;
const ANGLE_SCALE = 1e2;

const FLAG_TIME = 1;
const FLAG_VIEW = 2;
const FLAG_ZOOM = 4;
const FLAG_PITCH = 8;
const FLAG_BEARING = 16;
const FLAG_THEME = 32;
const FLAG_EXTRA = 64;
const FLAG_CAMERA_AT = 128;

type ScaledCenter = { lng: number; lat: number };
type ScaledPose = { zoom: number; pitch: number; bearing: number };
type ViewDelta = readonly [number, number, number, number];
type ByteCursor = { offset: number };

type NumberChannel = { mask: boolean[]; values: number[] };
type TextChannel = { mask: boolean[]; values: string[] };
type ViewChannel = { mask: boolean[]; values: ViewDelta[] };

type Channels = {
  steps: { dlng: number; dlat: number }[];
  time: NumberChannel | null;
  zoom: NumberChannel | null;
  pitch: NumberChannel | null;
  bearing: NumberChannel | null;
  view: ViewChannel | null;
  theme: TextChannel | null;
  extra: TextChannel | null;
  cameraAt: NumberChannel | null;
};

/**
 * Packed cruise. Centers are degrees * 1e5 (~1 m). Time, zoom, pitch, and
 * bearing are stored once, then only when a step differs.
 */
export function encodeMapReplayPacked(track: MapReplayTrack): string {
  const frames = track.frames;
  const first = frames[0];
  const stepMs = commonStep(frames);
  const origin = first ? scaleCenter(first) : { lng: 0, lat: 0 };
  const pose = first ? scalePose(first) : { zoom: 0, pitch: 0, bearing: 0 };
  const theme = first?.theme ?? '';
  const channels = channelsFor(frames, stepMs, origin, pose, theme);
  const flags = flagsFor(channels);
  const out: number[] = [PACKED_VERSION, flags];
  writeText(out, track.mapId);
  writeVarint(out, first ? Math.round(first.at) : 0);
  writeSigned(out, pose.zoom);
  writeSigned(out, pose.pitch);
  writeSigned(out, pose.bearing);
  writeText(out, theme);
  writeVarint(out, stepMs);
  writeVarint(out, frames.length);
  if (first) {
    writeSigned(out, origin.lng);
    writeSigned(out, origin.lat);
  }
  for (const step of channels.steps) {
    writeSigned(out, step.dlng);
    writeSigned(out, step.dlat);
  }
  writeNumberChannel(out, channels.time, false);
  writeNumberChannel(out, channels.zoom, true);
  writeNumberChannel(out, channels.pitch, true);
  writeNumberChannel(out, channels.bearing, true);
  writeViewChannel(out, channels.view);
  writeTextChannel(out, channels.theme);
  writeTextChannel(out, channels.extra);
  writeNumberChannel(out, channels.cameraAt, true);
  return MAP_REPLAY_PACKED_PREFIX + encodeBase64Url(Uint8Array.from(out));
}

export function decodeMapReplayPacked(text: string): MapReplayTrack {
  if (!text.startsWith(MAP_REPLAY_PACKED_PREFIX)) {
    throw new Error('Replay playback encoding is invalid');
  }
  const bytes = decodeBase64Url(text.slice(MAP_REPLAY_PACKED_PREFIX.length));
  const cursor: ByteCursor = { offset: 0 };
  const version = readByte(bytes, cursor);
  if (version !== PACKED_VERSION) throw new Error('Unsupported replay track version');
  const flags = readByte(bytes, cursor);
  const mapId = readText(bytes, cursor);
  const t0 = readVarint(bytes, cursor);
  let zoom = readSigned(bytes, cursor);
  let pitch = readSigned(bytes, cursor);
  let bearing = readSigned(bytes, cursor);
  let theme = readText(bytes, cursor);
  const stepMs = readVarint(bytes, cursor);
  const count = readVarint(bytes, cursor);
  let lng = 0;
  let lat = 0;
  if (count > 0) {
    lng = readSigned(bytes, cursor);
    lat = readSigned(bytes, cursor);
  }
  const steps = readSteps(bytes, cursor, count);
  const time = readNumberChannel(bytes, cursor, flags & FLAG_TIME, Math.max(0, count - 1), false);
  const zoomChannel = readNumberChannel(bytes, cursor, flags & FLAG_ZOOM, Math.max(0, count - 1), true);
  const pitchChannel = readNumberChannel(bytes, cursor, flags & FLAG_PITCH, Math.max(0, count - 1), true);
  const bearingChannel = readNumberChannel(bytes, cursor, flags & FLAG_BEARING, Math.max(0, count - 1), true);
  const view = readViewChannel(bytes, cursor, flags & FLAG_VIEW, count);
  const themeChannel = readTextChannel(bytes, cursor, flags & FLAG_THEME, Math.max(0, count - 1));
  const extra = readTextChannel(bytes, cursor, flags & FLAG_EXTRA, count);
  const cameraAt = readNumberChannel(bytes, cursor, flags & FLAG_CAMERA_AT, count, true);
  if (cursor.offset !== bytes.length) throw new Error('Replay playback encoding is invalid');

  const frames: MapReplayFrame[] = [];
  let at = t0;
  for (let index = 0; index < count; index += 1) {
    if (index > 0) {
      const step = steps[index - 1];
      if (!step) throw new Error('Replay playback encoding is invalid');
      at += time?.mask[index - 1] ? takeNumber(time) : stepMs;
      lng += step.dlng;
      lat += step.dlat;
      if (zoomChannel?.mask[index - 1]) zoom += takeNumber(zoomChannel);
      if (pitchChannel?.mask[index - 1]) pitch += takeNumber(pitchChannel);
      if (bearingChannel?.mask[index - 1]) bearing += takeNumber(bearingChannel);
      if (themeChannel?.mask[index - 1]) theme = takeText(themeChannel);
    }
    frames.push(frameAt(at, lng, lat, zoom, pitch, bearing, theme, view, extra, cameraAt, index));
  }
  return { version: MAP_REPLAY_TRACK_VERSION, mapId, frames };
}

function channelsFor(
  frames: readonly MapReplayFrame[],
  stepMs: number,
  origin: ScaledCenter,
  pose: ScaledPose,
  theme: string,
): Channels {
  const steps: Channels['steps'] = [];
  const time = emptyNumbers();
  const zoom = emptyNumbers();
  const pitch = emptyNumbers();
  const bearing = emptyNumbers();
  const view = emptyViews();
  const themes = emptyTexts();
  const extra = emptyTexts();
  const cameraAt = emptyNumbers();
  let lng = origin.lng;
  let lat = origin.lat;
  let zoomValue = pose.zoom;
  let pitchValue = pose.pitch;
  let bearingValue = pose.bearing;
  let themeValue = theme;
  frames.forEach((frame, index) => {
    const center = scaleCenter(frame);
    const scaled = scalePose(frame);
    if (index > 0) {
      const dt = Math.round(frame.at) - Math.round(frames[index - 1].at);
      pushNumber(time, dt !== stepMs, dt);
      steps.push({ dlng: center.lng - lng, dlat: center.lat - lat });
      pushNumber(zoom, scaled.zoom !== zoomValue, scaled.zoom - zoomValue);
      pushNumber(pitch, scaled.pitch !== pitchValue, scaled.pitch - pitchValue);
      pushNumber(bearing, scaled.bearing !== bearingValue, scaled.bearing - bearingValue);
      pushText(themes, frame.theme !== themeValue, frame.theme);
    }
    lng = center.lng;
    lat = center.lat;
    zoomValue = scaled.zoom;
    pitchValue = scaled.pitch;
    bearingValue = scaled.bearing;
    themeValue = frame.theme;
    const bounds = viewDelta(frame, center);
    pushView(view, bounds != null, bounds ?? [0, 0, 0, 0]);
    const payload = extraJson(frame);
    pushText(extra, payload != null, payload ?? '');
    const delta = cameraDelta(frame);
    pushNumber(cameraAt, delta !== 0, delta);
  });
  return {
    steps,
    time: present(time),
    zoom: present(zoom),
    pitch: present(pitch),
    bearing: present(bearing),
    view: presentViews(view),
    theme: presentTexts(themes),
    extra: presentTexts(extra),
    cameraAt: present(cameraAt),
  };
}

function frameAt(
  at: number,
  lng: number,
  lat: number,
  zoom: number,
  pitch: number,
  bearing: number,
  theme: string,
  view: ViewChannel | null,
  extra: TextChannel | null,
  cameraAt: NumberChannel | null,
  index: number,
): MapReplayFrame {
  const payload = extra?.mask[index] ? parseExtra(takeText(extra)) : { layers: {}, selection: null };
  const bounds = view?.mask[index] ? takeView(view) : null;
  const clock = cameraAt?.mask[index] ? at + takeNumber(cameraAt) : at;
  return {
    at,
    camera: {
      center: [lng / LNG_SCALE, lat / LNG_SCALE],
      zoom: zoom / ZOOM_SCALE,
      pitch: pitch / ANGLE_SCALE,
      bearing: bearing / ANGLE_SCALE,
      at: clock,
    },
    viewport: bounds
      ? {
          west: (lng + bounds[0]) / LNG_SCALE,
          south: (lat + bounds[1]) / LNG_SCALE,
          east: (lng + bounds[2]) / LNG_SCALE,
          north: (lat + bounds[3]) / LNG_SCALE,
        }
      : null,
    selection: payload.selection,
    layers: payload.layers,
    theme,
  };
}

function flagsFor(channels: Channels): number {
  return (channels.time ? FLAG_TIME : 0)
    | (channels.view ? FLAG_VIEW : 0)
    | (channels.zoom ? FLAG_ZOOM : 0)
    | (channels.pitch ? FLAG_PITCH : 0)
    | (channels.bearing ? FLAG_BEARING : 0)
    | (channels.theme ? FLAG_THEME : 0)
    | (channels.extra ? FLAG_EXTRA : 0)
    | (channels.cameraAt ? FLAG_CAMERA_AT : 0);
}

function commonStep(frames: readonly MapReplayFrame[]): number {
  const counts = new Map<number, number>();
  for (let index = 1; index < frames.length; index += 1) {
    const dt = Math.round(frames[index].at) - Math.round(frames[index - 1].at);
    counts.set(dt, (counts.get(dt) ?? 0) + 1);
  }
  let best = 0;
  let bestCount = 0;
  for (const [dt, count] of counts) {
    if (count > bestCount) {
      best = dt;
      bestCount = count;
    }
  }
  return best;
}

function scaleCenter(frame: MapReplayFrame): ScaledCenter {
  return {
    lng: Math.round(frame.camera.center[0] * LNG_SCALE),
    lat: Math.round(frame.camera.center[1] * LNG_SCALE),
  };
}

function scalePose(frame: MapReplayFrame): ScaledPose {
  return {
    zoom: Math.round(frame.camera.zoom * ZOOM_SCALE),
    pitch: Math.round(frame.camera.pitch * ANGLE_SCALE),
    bearing: Math.round(frame.camera.bearing * ANGLE_SCALE),
  };
}

function viewDelta(frame: MapReplayFrame, center: ScaledCenter): ViewDelta | null {
  const viewport = frame.viewport;
  if (!viewport) return null;
  return [
    Math.round(viewport.west * LNG_SCALE) - center.lng,
    Math.round(viewport.south * LNG_SCALE) - center.lat,
    Math.round(viewport.east * LNG_SCALE) - center.lng,
    Math.round(viewport.north * LNG_SCALE) - center.lat,
  ];
}

function cameraDelta(frame: MapReplayFrame): number {
  if (frame.camera.at === undefined) return 0;
  return Math.round(frame.camera.at) - Math.round(frame.at);
}

function extraJson(frame: MapReplayFrame): string | null {
  const hasLayers = Object.keys(frame.layers).length > 0;
  if (!hasLayers && frame.selection == null) return null;
  return JSON.stringify({
    ...(hasLayers ? { layers: frame.layers } : {}),
    ...(frame.selection ? { selection: frame.selection } : {}),
  });
}

function parseExtra(payload: string): Pick<MapReplayFrame, 'layers' | 'selection'> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new Error('Replay playback encoding is invalid');
  }
  if (!isRecord(parsed)) throw new Error('Replay playback encoding is invalid');
  const layers = isRecord(parsed.layers) ? parsed.layers as MapReplayFrame['layers'] : {};
  const selection = parsed.selection == null ? null : parsed.selection as MapReplayFrame['selection'];
  return { layers, selection };
}

function emptyNumbers(): NumberChannel {
  return { mask: [], values: [] };
}

function emptyTexts(): TextChannel {
  return { mask: [], values: [] };
}

function emptyViews(): ViewChannel {
  return { mask: [], values: [] };
}

function pushNumber(channel: NumberChannel, changed: boolean, value: number): void {
  channel.mask.push(changed);
  if (changed) channel.values.push(value);
}

function pushText(channel: TextChannel, changed: boolean, value: string): void {
  channel.mask.push(changed);
  if (changed) channel.values.push(value);
}

function pushView(channel: ViewChannel, changed: boolean, value: ViewDelta): void {
  channel.mask.push(changed);
  if (changed) channel.values.push(value);
}

function present(channel: NumberChannel): NumberChannel | null {
  return channel.values.length > 0 ? channel : null;
}

function presentTexts(channel: TextChannel): TextChannel | null {
  return channel.values.length > 0 ? channel : null;
}

function presentViews(channel: ViewChannel): ViewChannel | null {
  return channel.values.length > 0 ? channel : null;
}

function writeNumberChannel(out: number[], channel: NumberChannel | null, signed: boolean): void {
  if (!channel) return;
  writeMask(out, channel.mask);
  for (const value of channel.values) {
    if (signed) writeSigned(out, value);
    else writeVarint(out, value);
  }
}

function writeViewChannel(out: number[], channel: ViewChannel | null): void {
  if (!channel) return;
  writeMask(out, channel.mask);
  for (const bounds of channel.values) {
    for (const edge of bounds) writeSigned(out, edge);
  }
}

function writeTextChannel(out: number[], channel: TextChannel | null): void {
  if (!channel) return;
  writeMask(out, channel.mask);
  for (const value of channel.values) writeText(out, value);
}

function readSteps(bytes: Uint8Array, cursor: ByteCursor, count: number): { dlng: number; dlat: number }[] {
  const steps: { dlng: number; dlat: number }[] = [];
  for (let index = 1; index < count; index += 1) {
    steps.push({ dlng: readSigned(bytes, cursor), dlat: readSigned(bytes, cursor) });
  }
  return steps;
}

function readNumberChannel(
  bytes: Uint8Array,
  cursor: ByteCursor,
  enabled: number,
  count: number,
  signed: boolean,
): NumberChannel | null {
  if (!enabled) return null;
  const mask = readMask(bytes, cursor, count);
  const values: number[] = [];
  for (const bit of mask) {
    if (bit) values.push(signed ? readSigned(bytes, cursor) : readVarint(bytes, cursor));
  }
  return { mask, values };
}

function readViewChannel(
  bytes: Uint8Array,
  cursor: ByteCursor,
  enabled: number,
  count: number,
): ViewChannel | null {
  if (!enabled) return null;
  const mask = readMask(bytes, cursor, count);
  const values: ViewDelta[] = [];
  for (const bit of mask) {
    if (!bit) continue;
    values.push([
      readSigned(bytes, cursor),
      readSigned(bytes, cursor),
      readSigned(bytes, cursor),
      readSigned(bytes, cursor),
    ]);
  }
  return { mask, values };
}

function readTextChannel(
  bytes: Uint8Array,
  cursor: ByteCursor,
  enabled: number,
  count: number,
): TextChannel | null {
  if (!enabled) return null;
  const mask = readMask(bytes, cursor, count);
  const values: string[] = [];
  for (const bit of mask) {
    if (bit) values.push(readText(bytes, cursor));
  }
  return { mask, values };
}

function takeNumber(channel: NumberChannel): number {
  const value = channel.values.shift();
  if (value === undefined) throw new Error('Replay playback encoding is invalid');
  return value;
}

function takeText(channel: TextChannel): string {
  const value = channel.values.shift();
  if (value === undefined) throw new Error('Replay playback encoding is invalid');
  return value;
}

function takeView(channel: ViewChannel): ViewDelta {
  const value = channel.values.shift();
  if (!value) throw new Error('Replay playback encoding is invalid');
  return value;
}

function writeMask(out: number[], mask: readonly boolean[]): void {
  for (let index = 0; index < mask.length; index += 8) {
    let byte = 0;
    for (let bit = 0; bit < 8 && index + bit < mask.length; bit += 1) {
      if (mask[index + bit]) byte |= 1 << bit;
    }
    out.push(byte);
  }
}

function readMask(bytes: Uint8Array, cursor: ByteCursor, count: number): boolean[] {
  const bits: boolean[] = [];
  while (bits.length < count) {
    const byte = readByte(bytes, cursor);
    for (let bit = 0; bit < 8 && bits.length < count; bit += 1) {
      bits.push(((byte >> bit) & 1) === 1);
    }
  }
  return bits;
}

function writeText(out: number[], value: string): void {
  const bytes = new TextEncoder().encode(value);
  writeVarint(out, bytes.length);
  for (const byte of bytes) out.push(byte);
}

function readText(bytes: Uint8Array, cursor: ByteCursor): string {
  const length = readVarint(bytes, cursor);
  const start = cursor.offset;
  cursor.offset += length;
  if (cursor.offset > bytes.length) throw new Error('Replay playback encoding is invalid');
  return new TextDecoder().decode(bytes.subarray(start, cursor.offset));
}

function writeSigned(out: number[], value: number): void {
  writeVarint(out, value >= 0 ? value * 2 : (-value * 2) - 1);
}

function readSigned(bytes: Uint8Array, cursor: ByteCursor): number {
  const value = readVarint(bytes, cursor);
  return value % 2 === 0 ? value / 2 : -((value + 1) / 2);
}

function writeVarint(out: number[], value: number): void {
  let rest = value;
  while (rest > 127) {
    out.push((rest % 128) | 0x80);
    rest = Math.floor(rest / 128);
  }
  out.push(rest);
}

function readVarint(bytes: Uint8Array, cursor: ByteCursor): number {
  let result = 0;
  let shift = 0;
  while (cursor.offset < bytes.length && shift <= 56) {
    const byte = readByte(bytes, cursor);
    result += (byte & 0x7f) * (2 ** shift);
    if ((byte & 0x80) === 0) return result;
    shift += 7;
  }
  throw new Error('Replay playback encoding is invalid');
}

function readByte(bytes: Uint8Array, cursor: ByteCursor): number {
  if (cursor.offset >= bytes.length) throw new Error('Replay playback encoding is invalid');
  const value = bytes[cursor.offset];
  cursor.offset += 1;
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
