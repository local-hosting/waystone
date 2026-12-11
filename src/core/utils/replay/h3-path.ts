import {
  coordinatesToH3,
  h3Neighbors,
  h3ResolutionFromZoom,
  h3ToCoordinates,
} from '@local-hosting/waystone/h3';
import type { MapReplayEase, MapReplayFrame, MapReplayTrack } from '../../types/replay';
import { MAP_REPLAY_PATH_PREFIX, MAP_REPLAY_TRACK_VERSION } from '../../types/replay';

const PATH_VERSION = 1;
const STATIC_FLAG = 1;
const PACE_FLAG = 2;
const EASE_FLAG = 4;

const REPLAY_EASES = ['smooth', 'linear', 'in', 'out'] as const;

const PACE_KEYS: readonly { at: number; weight: number }[] = [
  { at: 0, weight: 240 },
  { at: 0.14, weight: 150 },
  { at: 0.32, weight: 90 },
  { at: 0.62, weight: 80 },
  { at: 0.82, weight: 120 },
  { at: 1, weight: 250 },
];
const ZOOM_SCALE = 1000;
const ANGLE_SCALE = 100;
const MIN_STEP_MS = 50;
const IDLE_STEP_MS = 650;
const MAX_HOP = 128;
const ZOOM_EPSILON = 0.05;
const PITCH_EPSILON = 1;

type PathRun = { direction: number; count: number };

type SteadyView = {
  zoom: number;
  pitch: number;
  bearing: number;
  theme: string;
  layers: MapReplayFrame['layers'];
  selection: MapReplayFrame['selection'];
};

type ByteCursor = { offset: number };

export function encodeMapReplayPath(track: MapReplayTrack): string | null {
  if (track.frames.length === 0) return null;
  const view = steadyView(track.frames);
  if (!view) return null;
  const resolution = h3ResolutionFromZoom(view.zoom);
  const cells = cellsForFrames(track.frames, resolution);
  if (!cells) return null;
  const runs = runsForCells(cells);
  if (!runs) return null;
  const bytes = writePath(
    track.mapId,
    resolution,
    cells[0],
    view,
    stepDuration(track.frames, cells.length - 1),
    runs,
    track.ease ?? 'smooth',
  );
  return MAP_REPLAY_PATH_PREFIX + encodeBase64Url(Uint8Array.from(bytes));
}

export function decodeMapReplayPath(text: string): MapReplayTrack {
  if (!text.startsWith(MAP_REPLAY_PATH_PREFIX)) {
    throw new Error('Replay playback encoding is invalid');
  }
  const bytes = decodeBase64Url(text.slice(MAP_REPLAY_PATH_PREFIX.length));
  const cursor: ByteCursor = { offset: 0 };
  const version = readByte(bytes, cursor);
  if (version !== PATH_VERSION) throw new Error('Unsupported replay path version');
  const flags = readByte(bytes, cursor);
  if ((flags & ~(STATIC_FLAG | PACE_FLAG | EASE_FLAG)) !== 0) throw new Error('Unsupported replay path version');
  const resolution = readByte(bytes, cursor);
  if (resolution > 15) throw new Error('Replay path is truncated');
  const mapId = readText(bytes, cursor);
  const start = readCell(bytes, cursor);
  const zoom = readSigned(bytes, cursor) / ZOOM_SCALE;
  const pitch = readSigned(bytes, cursor) / ANGLE_SCALE;
  const bearing = readSigned(bytes, cursor) / ANGLE_SCALE;
  const stepMs = readVarint(bytes, cursor);
  const theme = readText(bytes, cursor);
  const runs = readRuns(bytes, cursor);
  const pace = (flags & PACE_FLAG) === 0 ? null : readPace(bytes, cursor);
  const ease = (flags & EASE_FLAG) === 0 ? 'smooth' : readEase(bytes, cursor);
  const staticView = (flags & STATIC_FLAG) === 0 ? null : readStatic(bytes, cursor);
  if (cursor.offset !== bytes.length) throw new Error('Replay path is truncated');
  const cells = expandRuns(start, runs);
  const times = pacedFrameTimes(cells.length, stepMs * Math.max(0, cells.length - 1), pace);
  return {
    version: MAP_REPLAY_TRACK_VERSION,
    mapId,
    frames: cells.map((cell, index) => frameAt(cell, times[index] ?? 0, zoom, pitch, bearing, theme, staticView)),
    ease,
  };
}

function steadyView(frames: readonly MapReplayFrame[]): SteadyView | null {
  const first = frames[0];
  if (!first) return null;
  const layersKey = JSON.stringify(first.layers);
  const selectionKey = JSON.stringify(first.selection);
  for (const frame of frames) {
    if (Math.abs(frame.camera.zoom - first.camera.zoom) > ZOOM_EPSILON) return null;
    if (Math.abs(frame.camera.pitch - first.camera.pitch) > PITCH_EPSILON) return null;
    if (frame.theme !== first.theme) return null;
    if (JSON.stringify(frame.layers) !== layersKey) return null;
    if (JSON.stringify(frame.selection) !== selectionKey) return null;
  }
  return {
    zoom: first.camera.zoom,
    pitch: first.camera.pitch,
    bearing: first.camera.bearing,
    theme: first.theme,
    layers: first.layers,
    selection: first.selection,
  };
}

function cellsForFrames(frames: readonly MapReplayFrame[], resolution: number): string[] | null {
  const toCell = coordinatesToH3(resolution);
  const cells: string[] = [];
  for (const frame of frames) {
    const [lng, lat] = frame.camera.center;
    let cell: string;
    try {
      cell = toCell([lat, lng]);
    } catch {
      return null;
    }
    if (cells.length === 0) {
      cells.push(cell);
      continue;
    }
    if (cell === cells[cells.length - 1]) continue;
    const path = neighborPath(cells[cells.length - 1], cell);
    if (!path) return null;
    for (let index = 1; index < path.length; index += 1) cells.push(path[index]);
  }
  return cells;
}

function neighborPath(from: string, to: string): string[] | null {
  if (from === to) return [from];
  const previous = new Map<string, string>();
  const seen = new Set<string>([from]);
  const queue = [from];
  while (queue.length > 0 && seen.size <= MAX_HOP) {
    const current = queue.shift();
    if (!current) break;
    for (const next of neighborDisk(current)) {
      if (seen.has(next)) continue;
      seen.add(next);
      previous.set(next, current);
      if (next === to) return unwind(previous, from, to);
      queue.push(next);
    }
  }
  return null;
}

function unwind(previous: ReadonlyMap<string, string>, from: string, to: string): string[] {
  const path = [to];
  let cursor = to;
  while (cursor !== from) {
    const prior = previous.get(cursor);
    if (!prior) return [from];
    path.push(prior);
    cursor = prior;
  }
  path.reverse();
  return path;
}

function neighborDisk(origin: string): string[] {
  return h3Neighbors(origin, 1).filter((cell) => cell !== origin);
}

function runsForCells(cells: readonly string[]): PathRun[] | null {
  const runs: PathRun[] = [];
  for (let index = 1; index < cells.length; index += 1) {
    const direction = directionBetween(cells[index - 1], cells[index]);
    if (direction == null) return null;
    const last = runs[runs.length - 1];
    if (last && last.direction === direction) last.count += 1;
    else runs.push({ direction, count: 1 });
  }
  return runs;
}

function directionBetween(origin: string, neighbor: string): number | null {
  const index = neighborDisk(origin).indexOf(neighbor);
  return index < 0 ? null : index;
}

function cellInDirection(origin: string, direction: number): string | null {
  return neighborDisk(origin)[direction] ?? null;
}

function stepDuration(frames: readonly MapReplayFrame[], steps: number): number {
  if (steps <= 0) return 0;
  const span = frames[frames.length - 1].at - frames[0].at;
  if (span <= 0) return IDLE_STEP_MS;
  return Math.max(MIN_STEP_MS, Math.round(span / steps));
}

function writePath(
  mapId: string,
  resolution: number,
  start: string,
  view: SteadyView,
  stepMs: number,
  runs: readonly PathRun[],
  ease: MapReplayEase,
): number[] {
  const out: number[] = [];
  const staticBytes = staticPayload(view);
  const flags = (staticBytes ? STATIC_FLAG : 0) | PACE_FLAG | EASE_FLAG;
  out.push(PATH_VERSION, flags, resolution);
  writeText(out, mapId);
  writeCell(out, start);
  writeVarint(out, zigzag(Math.round(view.zoom * ZOOM_SCALE)));
  writeVarint(out, zigzag(Math.round(view.pitch * ANGLE_SCALE)));
  writeVarint(out, zigzag(Math.round(view.bearing * ANGLE_SCALE)));
  writeVarint(out, stepMs);
  writeText(out, view.theme);
  writeVarint(out, runs.length);
  for (const run of runs) {
    out.push(run.direction);
    writeVarint(out, run.count);
  }
  writePace(out, ease);
  if (staticBytes) {
    writeVarint(out, staticBytes.length);
    for (const byte of staticBytes) out.push(byte);
  }
  return out;
}

function staticPayload(view: SteadyView): Uint8Array | null {
  if (Object.keys(view.layers).length === 0 && view.selection == null) return null;
  return new TextEncoder().encode(JSON.stringify({ layers: view.layers, selection: view.selection }));
}

function readRuns(bytes: Uint8Array, cursor: ByteCursor): PathRun[] {
  const count = readVarint(bytes, cursor);
  const runs: PathRun[] = [];
  for (let index = 0; index < count; index += 1) {
    const direction = readByte(bytes, cursor);
    const steps = readVarint(bytes, cursor);
    if (direction > 5 || steps < 1) throw new Error('Replay path is truncated');
    runs.push({ direction, count: steps });
  }
  return runs;
}

function expandRuns(start: string, runs: readonly PathRun[]): string[] {
  const cells = [start];
  let cursor = start;
  for (const run of runs) {
    for (let step = 0; step < run.count; step += 1) {
      const next = cellInDirection(cursor, run.direction);
      if (!next) throw new Error('Replay path is truncated');
      cells.push(next);
      cursor = next;
    }
  }
  return cells;
}

function readStatic(bytes: Uint8Array, cursor: ByteCursor): Pick<SteadyView, 'layers' | 'selection'> {
  const payload = readText(bytes, cursor);
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new Error('Replay path is truncated');
  }
  if (!isRecord(parsed) || !isRecord(parsed.layers)) throw new Error('Replay path is truncated');
  return {
    layers: parsed.layers as MapReplayFrame['layers'],
    selection: readSelection(parsed.selection),
  };
}

function readSelection(value: unknown): MapReplayFrame['selection'] {
  if (value == null) return null;
  if (!isRecord(value) || typeof value.id !== 'string') throw new Error('Replay path is truncated');
  return value as MapReplayFrame['selection'];
}

function paceKeysFor(ease: MapReplayEase): readonly { at: number; weight: number }[] {
  switch (ease) {
    case 'linear':
      return [{ at: 0, weight: 100 }, { at: 1, weight: 100 }];
    case 'in':
      return [{ at: 0, weight: 250 }, { at: 0.4, weight: 140 }, { at: 1, weight: 70 }];
    case 'out':
      return [{ at: 0, weight: 70 }, { at: 0.6, weight: 140 }, { at: 1, weight: 250 }];
    case 'smooth':
      return PACE_KEYS;
    default: {
      const unreachable: never = ease;
      return unreachable;
    }
  }
}

function writePace(out: number[], ease: MapReplayEase): void {
  const keys = paceKeysFor(ease);
  out.push(keys.length);
  for (const key of keys) {
    out.push(Math.round(key.at * 255), Math.min(255, key.weight));
  }
  out.push(REPLAY_EASES.indexOf(ease));
}

function readEase(bytes: Uint8Array, cursor: ByteCursor): MapReplayEase {
  const ease = REPLAY_EASES[readByte(bytes, cursor)];
  if (!ease) throw new Error('Replay path is truncated');
  return ease;
}

function readPace(bytes: Uint8Array, cursor: ByteCursor): { at: number; weight: number }[] {
  const count = readByte(bytes, cursor);
  if (count < 2) throw new Error('Replay path is truncated');
  const keys: { at: number; weight: number }[] = [];
  for (let index = 0; index < count; index += 1) {
    const at = readByte(bytes, cursor) / 255;
    const weight = readByte(bytes, cursor);
    if (weight < 1) throw new Error('Replay path is truncated');
    keys.push({ at, weight });
  }
  return keys;
}

function paceWeight(progress: number, keys: readonly { at: number; weight: number }[]): number {
  const first = keys[0];
  if (!first || progress <= first.at) return first?.weight ?? 1;
  for (let index = 1; index < keys.length; index += 1) {
    const next = keys[index];
    const previous = keys[index - 1];
    if (!next || !previous || progress > next.at) continue;
    const span = next.at - previous.at;
    const t = span === 0 ? 1 : (progress - previous.at) / span;
    const eased = t * t * (3 - 2 * t);
    return previous.weight + (next.weight - previous.weight) * eased;
  }
  return keys[keys.length - 1]?.weight ?? first.weight;
}

function pacedFrameTimes(
  count: number,
  spanMs: number,
  keys: readonly { at: number; weight: number }[] | null,
): number[] {
  if (count <= 1) return [0];
  if (!keys || keys.length < 2 || spanMs <= 0) {
    return Array.from({ length: count }, (_, index) => Math.round((spanMs * index) / (count - 1)));
  }
  const weights: number[] = [];
  for (let index = 0; index < count - 1; index += 1) {
    weights.push(paceWeight(index / (count - 1), keys));
  }
  const sum = weights.reduce((total, weight) => total + weight, 0);
  const exact = weights.map((weight) => (spanMs * weight) / sum);
  const gaps = exact.map((value) => Math.floor(value));
  let leftover = Math.round(spanMs) - gaps.reduce((total, gap) => total + gap, 0);
  const remainder = exact
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac);
  for (let index = 0; leftover > 0; index += 1) {
    const slot = remainder[index % remainder.length];
    if (!slot) break;
    gaps[slot.index] = (gaps[slot.index] ?? 0) + 1;
    leftover -= 1;
  }
  const times = [0];
  for (const gap of gaps) {
    const step = Math.max(MIN_STEP_MS, gap);
    times.push((times[times.length - 1] ?? 0) + step);
  }
  return times;
}

function frameAt(
  cell: string,
  at: number,
  zoom: number,
  pitch: number,
  bearing: number,
  theme: string,
  staticView: Pick<SteadyView, 'layers' | 'selection'> | null,
): MapReplayFrame {
  const [lat, lng] = h3ToCoordinates(cell);
  const layers = staticView ? cloneValue(staticView.layers) : {};
  const selection = staticView?.selection ? cloneValue(staticView.selection) : null;
  return {
    at,
    camera: { center: [lng, lat], zoom, pitch, bearing, at },
    viewport: null,
    selection,
    layers,
    theme,
  };
}

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function writeCell(out: number[], index: string): void {
  let value = BigInt(`0x${index}`);
  const bytes = new Array<number>(8);
  for (let slot = 7; slot >= 0; slot -= 1) {
    bytes[slot] = Number(value & 0xffn);
    value >>= 8n;
  }
  for (const byte of bytes) out.push(byte);
}

function readCell(bytes: Uint8Array, cursor: ByteCursor): string {
  let value = 0n;
  for (let slot = 0; slot < 8; slot += 1) {
    value = (value << 8n) | BigInt(readByte(bytes, cursor));
  }
  return value.toString(16).padStart(15, '0');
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
  if (cursor.offset > bytes.length) throw new Error('Replay path is truncated');
  return new TextDecoder().decode(bytes.subarray(start, cursor.offset));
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
  while (cursor.offset < bytes.length && shift <= 28) {
    const byte = readByte(bytes, cursor);
    result += (byte & 0x7f) * (2 ** shift);
    if ((byte & 0x80) === 0) return result;
    shift += 7;
  }
  throw new Error('Replay path is truncated');
}

function readSigned(bytes: Uint8Array, cursor: ByteCursor): number {
  const value = readVarint(bytes, cursor);
  return (value & 1) === 1 ? -((value + 1) >> 1) : value >> 1;
}

function readByte(bytes: Uint8Array, cursor: ByteCursor): number {
  if (cursor.offset >= bytes.length) throw new Error('Replay path is truncated');
  const value = bytes[cursor.offset];
  cursor.offset += 1;
  return value;
}

function zigzag(value: number): number {
  return value < 0 ? ((-value) << 1) | 1 : value << 1;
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
