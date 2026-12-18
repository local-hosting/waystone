import type { MapReplayFrame, MapReplayTrack } from '../../types/replay';

const LNG_SCALE = 1e7;
const ZOOM_SCALE = 1e3;
const ANGLE_SCALE = 1e2;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

type ScaledCamera = {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
};

type ByteCursor = {
  offset: number;
};

/**
 * Protobuf-style track. Camera numbers are scaled integers, and each frame
 * stores only the change from the previous step.
 * lng/lat degrees * 1e7, zoom * 1e3, pitch/bearing * 1e2.
 */
export function encodeReplayTrackBytes(track: MapReplayTrack): Uint8Array {
  const out: number[] = [];
  writeVarintField(out, 1, track.version);
  writeString(out, 2, track.mapId);
  let at = 0;
  let camera = zeroCamera();
  let theme = '';
  for (const frame of track.frames) {
    writeMessage(out, 3, encodeFrame(frame, { at, camera, theme }));
    at = Math.round(frame.at);
    camera = scaleCamera(frame.camera);
    theme = frame.theme;
  }
  return Uint8Array.from(out);
}

export function decodeReplayTrackBytes(bytes: Uint8Array): {
  version: number;
  mapId: string;
  frames: MapReplayFrame[];
} {
  const cursor = { offset: 0 };
  let version = 0;
  let mapId = '';
  const frames: MapReplayFrame[] = [];
  let at = 0;
  let camera = zeroCamera();
  let theme = '';
  while (cursor.offset < bytes.length) {
    const key = readVarint(bytes, cursor);
    const field = key >> 3;
    const wire = key & 7;
    if (field === 1 && wire === 0) version = readVarint(bytes, cursor);
    else if (field === 2 && wire === 2) mapId = readString(bytes, cursor);
    else if (field === 3 && wire === 2) {
      const frame = decodeFrame(readBytes(bytes, cursor), { at, camera, theme });
      frames.push(frame);
      at = frame.at;
      camera = scaleCamera(frame.camera);
      theme = frame.theme;
    } else {
      skipField(bytes, cursor, wire);
    }
  }
  return { version, mapId, frames };
}

function encodeFrame(
  frame: MapReplayFrame,
  previous: { at: number; camera: ScaledCamera; theme: string },
): number[] {
  const out: number[] = [];
  const scaled = scaleCamera(frame.camera);
  writeVarintField(out, 1, Math.round(frame.at) - previous.at);
  writeSignedField(out, 2, scaled.lng - previous.camera.lng);
  writeSignedField(out, 3, scaled.lat - previous.camera.lat);
  writeSignedField(out, 4, scaled.zoom - previous.camera.zoom);
  writeSignedField(out, 5, scaled.pitch - previous.camera.pitch);
  writeSignedField(out, 6, scaled.bearing - previous.camera.bearing);
  if (frame.camera.at !== undefined && Math.round(frame.camera.at) !== Math.round(frame.at)) {
    writeVarintField(out, 7, Math.round(frame.camera.at));
  }
  if (frame.viewport) {
    const viewport: number[] = [];
    writeSignedField(viewport, 1, Math.round(frame.viewport.west * LNG_SCALE), true);
    writeSignedField(viewport, 2, Math.round(frame.viewport.south * LNG_SCALE), true);
    writeSignedField(viewport, 3, Math.round(frame.viewport.east * LNG_SCALE), true);
    writeSignedField(viewport, 4, Math.round(frame.viewport.north * LNG_SCALE), true);
    writeMessage(out, 8, viewport);
  }
  if (frame.selection) {
    const selection: number[] = [];
    writeString(selection, 1, frame.selection.id);
    if (frame.selection.kind) writeString(selection, 2, frame.selection.kind);
    if (frame.selection.coordinates) {
      writeSignedField(selection, 3, Math.round(frame.selection.coordinates[0] * LNG_SCALE), true);
      writeSignedField(selection, 4, Math.round(frame.selection.coordinates[1] * LNG_SCALE), true);
    }
    if (frame.selection.properties && Object.keys(frame.selection.properties).length > 0) {
      writeString(selection, 5, JSON.stringify(frame.selection.properties));
    }
    writeMessage(out, 9, selection);
  }
  if (Object.keys(frame.layers).length > 0) writeString(out, 10, JSON.stringify(frame.layers));
  if (frame.theme !== previous.theme) writeString(out, 11, frame.theme);
  return out;
}

function decodeFrame(
  bytes: Uint8Array,
  previous: { at: number; camera: ScaledCamera; theme: string },
): MapReplayFrame {
  const cursor = { offset: 0 };
  const camera = { ...previous.camera };
  let at = previous.at;
  let cameraAt: number | undefined;
  let viewport: MapReplayFrame['viewport'] = null;
  let selection: MapReplayFrame['selection'] = null;
  let layers: MapReplayFrame['layers'] = {};
  let theme = previous.theme;
  while (cursor.offset < bytes.length) {
    const key = readVarint(bytes, cursor);
    const field = key >> 3;
    const wire = key & 7;
    if (field === 1 && wire === 0) at += readVarint(bytes, cursor);
    else if (field === 2 && wire === 0) camera.lng += unzigzag(readVarint(bytes, cursor));
    else if (field === 3 && wire === 0) camera.lat += unzigzag(readVarint(bytes, cursor));
    else if (field === 4 && wire === 0) camera.zoom += unzigzag(readVarint(bytes, cursor));
    else if (field === 5 && wire === 0) camera.pitch += unzigzag(readVarint(bytes, cursor));
    else if (field === 6 && wire === 0) camera.bearing += unzigzag(readVarint(bytes, cursor));
    else if (field === 7 && wire === 0) cameraAt = readVarint(bytes, cursor);
    else if (field === 8 && wire === 2) viewport = decodeViewport(readBytes(bytes, cursor));
    else if (field === 9 && wire === 2) selection = decodeSelection(readBytes(bytes, cursor));
    else if (field === 10 && wire === 2) layers = JSON.parse(readString(bytes, cursor)) as MapReplayFrame['layers'];
    else if (field === 11 && wire === 2) theme = readString(bytes, cursor);
    else skipField(bytes, cursor, wire);
  }
  return {
    at,
    camera: {
      center: [camera.lng / LNG_SCALE, camera.lat / LNG_SCALE],
      zoom: camera.zoom / ZOOM_SCALE,
      pitch: camera.pitch / ANGLE_SCALE,
      bearing: camera.bearing / ANGLE_SCALE,
      at: cameraAt ?? at,
    },
    viewport,
    selection,
    layers,
    theme,
  };
}

function decodeViewport(bytes: Uint8Array): MapReplayFrame['viewport'] {
  const cursor = { offset: 0 };
  const bounds = { west: 0, south: 0, east: 0, north: 0 };
  while (cursor.offset < bytes.length) {
    const key = readVarint(bytes, cursor);
    const field = key >> 3;
    const wire = key & 7;
    if (wire !== 0) {
      skipField(bytes, cursor, wire);
      continue;
    }
    const value = unzigzag(readVarint(bytes, cursor)) / LNG_SCALE;
    if (field === 1) bounds.west = value;
    else if (field === 2) bounds.south = value;
    else if (field === 3) bounds.east = value;
    else if (field === 4) bounds.north = value;
  }
  return bounds;
}

function decodeSelection(bytes: Uint8Array): MapReplayFrame['selection'] {
  const cursor = { offset: 0 };
  let id = '';
  let kind: string | undefined;
  let lng: number | undefined;
  let lat: number | undefined;
  let properties: Record<string, unknown> | undefined;
  while (cursor.offset < bytes.length) {
    const key = readVarint(bytes, cursor);
    const field = key >> 3;
    const wire = key & 7;
    if (field === 1 && wire === 2) id = readString(bytes, cursor);
    else if (field === 2 && wire === 2) kind = readString(bytes, cursor);
    else if (field === 3 && wire === 0) lng = unzigzag(readVarint(bytes, cursor)) / LNG_SCALE;
    else if (field === 4 && wire === 0) lat = unzigzag(readVarint(bytes, cursor)) / LNG_SCALE;
    else if (field === 5 && wire === 2) properties = JSON.parse(readString(bytes, cursor)) as Record<string, unknown>;
    else skipField(bytes, cursor, wire);
  }
  return {
    id,
    kind,
    coordinates: lng !== undefined && lat !== undefined ? [lng, lat] : undefined,
    properties,
  };
}

function scaleCamera(camera: MapReplayFrame['camera']): ScaledCamera {
  return {
    lng: Math.round(camera.center[0] * LNG_SCALE),
    lat: Math.round(camera.center[1] * LNG_SCALE),
    zoom: Math.round(camera.zoom * ZOOM_SCALE),
    pitch: Math.round(camera.pitch * ANGLE_SCALE),
    bearing: Math.round(camera.bearing * ANGLE_SCALE),
  };
}

function zeroCamera(): ScaledCamera {
  return { lng: 0, lat: 0, zoom: 0, pitch: 0, bearing: 0 };
}

function writeTag(out: number[], field: number, wire: number): void {
  writeVarint(out, (field << 3) | wire);
}

function writeVarintField(out: number[], field: number, value: number, required = false): void {
  if (value === 0 && !required) return;
  writeTag(out, field, 0);
  writeVarint(out, value);
}

function writeSignedField(out: number[], field: number, value: number, required = false): void {
  writeVarintField(out, field, zigzag(value), required);
}

function writeString(out: number[], field: number, value: string): void {
  const bytes = textEncoder.encode(value);
  writeTag(out, field, 2);
  writeVarint(out, bytes.length);
  for (const byte of bytes) out.push(byte);
}

function writeMessage(out: number[], field: number, message: number[]): void {
  writeTag(out, field, 2);
  writeVarint(out, message.length);
  for (const byte of message) out.push(byte);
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
    const byte = bytes[cursor.offset];
    cursor.offset += 1;
    result += (byte & 0x7f) * (2 ** shift);
    if ((byte & 0x80) === 0) return result;
    shift += 7;
  }
  throw new Error('Replay playback encoding is invalid');
}

function readBytes(bytes: Uint8Array, cursor: ByteCursor): Uint8Array {
  const length = readVarint(bytes, cursor);
  const end = cursor.offset + length;
  if (end > bytes.length) throw new Error('Replay playback encoding is invalid');
  const slice = bytes.slice(cursor.offset, end);
  cursor.offset = end;
  return slice;
}

function readString(bytes: Uint8Array, cursor: ByteCursor): string {
  return textDecoder.decode(readBytes(bytes, cursor));
}

function skipField(bytes: Uint8Array, cursor: ByteCursor, wire: number): void {
  if (wire === 0) {
    readVarint(bytes, cursor);
    return;
  }
  if (wire === 1) {
    cursor.offset += 8;
    return;
  }
  if (wire === 5) {
    cursor.offset += 4;
    return;
  }
  if (wire === 2) {
    readBytes(bytes, cursor);
    return;
  }
  throw new Error('Replay playback encoding is invalid');
}

function zigzag(value: number): number {
  return value >= 0 ? value * 2 : (-value * 2) - 1;
}

function unzigzag(value: number): number {
  return value % 2 === 0 ? value / 2 : -((value + 1) / 2);
}
