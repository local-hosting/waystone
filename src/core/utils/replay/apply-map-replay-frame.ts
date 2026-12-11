import type { MapSession } from '../../types/map-session';
import type { MapReplayEase, MapReplayFrame } from '../../types/replay';
import { isSameMapCamera, type MapCameraMotion } from '../camera';
import { cloneMapCamera } from '../map-session/ports/map-persist-port';

const MAX_STORYBOARD_MOTION_MS = 1800;
const STORYBOARD_BEARING_TURN_DEG = 15;
const STORYBOARD_FINAL_BEARING_TURN_DEG = 8;
const STORYBOARD_BEARING_LOOKAHEAD = 4;

export function shortestBearingDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

function wrapBearing(bearing: number): number {
  return ((bearing % 360) + 360) % 360;
}

export function steadyStoryboardBearings(bearings: readonly number[]): number[] {
  if (bearings.length === 0) return [];
  const steady: number[] = [];
  let held = bearings[0] ?? 0;
  steady.push(held);
  for (let index = 1; index < bearings.length; index += 1) {
    const target = bearings[index] ?? held;
    const delta = shortestBearingDelta(held, target);
    const lookIndex = Math.min(bearings.length - 1, index + STORYBOARD_BEARING_LOOKAHEAD);
    const lookDelta = shortestBearingDelta(held, bearings[lookIndex] ?? held);
    const turnDeg = lookIndex === index ? STORYBOARD_FINAL_BEARING_TURN_DEG : STORYBOARD_BEARING_TURN_DEG;
    const sustained =
      lookIndex === index
        ? Math.abs(delta) >= turnDeg
        : Math.abs(delta) >= turnDeg &&
          Math.abs(lookDelta) >= turnDeg &&
          Math.sign(delta) === Math.sign(lookDelta);
    if (sustained) held = wrapBearing(held + delta);
    steady.push(held);
  }
  return steady;
}

export function storyboardEasing(
  index: number,
  frameCount: number,
  ease: MapReplayEase = 'smooth',
): MapCameraMotion {
  if (frameCount <= 1 || ease === 'linear') return 'linear';
  if (ease === 'in') return index === 1 && frameCount > 4 ? 'in' : 'linear';
  if (ease === 'out') return index >= frameCount - 1 ? 'out' : 'linear';
  if (index >= frameCount - 1) return 'out';
  if (index === 1 && frameCount > 4) return 'in';
  return 'linear';
}

type DroneKeyframe = { at: number; zoom: number; pitch: number; lead: number };

const DRONE_KEYS: readonly DroneKeyframe[] = [
  { at: 0, zoom: -2.2, pitch: 16, lead: 32 },
  { at: 0.16, zoom: -0.2, pitch: 48, lead: 8 },
  { at: 0.38, zoom: 0.9, pitch: 58, lead: 0 },
  { at: 0.7, zoom: 0.45, pitch: 54, lead: 0 },
  { at: 0.86, zoom: -0.3, pitch: 34, lead: -14 },
  { at: 1, zoom: -2, pitch: 18, lead: -28 },
];

const DRONE_COURSE_SPAN = 6;
const DRONE_MAX_YAW_DEG = 6;
const COURSE_SMOOTH_RADIUS = 16;

export function droneStoryboard(frames: readonly MapReplayFrame[]): MapReplayFrame[] | null {
  if (!isFlatCruise(frames)) return null;
  const centers = normalizeCourse(frames.map((frame) => frame.camera.center));
  const courseFrames = frames.map((frame, index) => withCenter(frame, centers[index] ?? frame.camera.center));
  const cruiseZoom = frames[0]?.camera.zoom ?? 8;
  let heldBearing = 0;
  return courseFrames.map((frame, index) => {
    const progress = frames.length === 1 ? 0 : index / (frames.length - 1);
    const shot = droneShotAt(progress);
    const course = pathCourse(courseFrames, index);
    const ahead = pathCourse(courseFrames, Math.min(courseFrames.length - 1, index + DRONE_COURSE_SPAN));
    const bearing = wrapBearing(course + shot.lead + shortestBearingDelta(course, ahead) * 0.25);
    if (index === 0) heldBearing = bearing;
    else heldBearing = wrapBearing(heldBearing + clamp(shortestBearingDelta(heldBearing, bearing), -DRONE_MAX_YAW_DEG, DRONE_MAX_YAW_DEG));
    return {
      ...frame,
      camera: {
        ...frame.camera,
        center: frame.camera.center,
        zoom: clamp(cruiseZoom + shot.zoom, 2, 16),
        pitch: clamp(shot.pitch, 0, 58),
        bearing: heldBearing,
      },
    };
  });
}

function isFlatCruise(frames: readonly MapReplayFrame[]): boolean {
  const first = frames[0];
  if (!first || frames.length < 2) return false;
  return frames.every((frame) =>
    Math.abs(frame.camera.zoom - first.camera.zoom) <= 0.05 &&
    Math.abs(frame.camera.pitch - first.camera.pitch) <= 1,
  );
}

function droneShotAt(progress: number): DroneKeyframe {
  const first = DRONE_KEYS[0];
  if (!first || progress <= first.at) return first ?? { at: 0, zoom: 0, pitch: 0, lead: 0 };
  for (let index = 1; index < DRONE_KEYS.length; index += 1) {
    const next = DRONE_KEYS[index];
    const previous = DRONE_KEYS[index - 1];
    if (!next || !previous || progress > next.at) continue;
    const span = next.at - previous.at;
    const eased = smoothstep(span === 0 ? 1 : (progress - previous.at) / span);
    return {
      at: progress,
      zoom: previous.zoom + (next.zoom - previous.zoom) * eased,
      pitch: previous.pitch + (next.pitch - previous.pitch) * eased,
      lead: previous.lead + (next.lead - previous.lead) * eased,
    };
  }
  return DRONE_KEYS[DRONE_KEYS.length - 1] ?? first;
}

function withCenter(frame: MapReplayFrame, center: [number, number]): MapReplayFrame {
  return { ...frame, camera: { ...frame.camera, center } };
}

function normalizeCourse(centers: readonly [number, number][]): [number, number][] {
  if (centers.length < 3) return centers.map((center) => [center[0], center[1]]);
  const guide = smoothCourse(centers);
  const lengths = courseLengths(guide);
  let traveled = 0;
  return centers.map((point, index) => {
    if (index === 0 || index === centers.length - 1) return [point[0], point[1]];
    const hit = projectCourse(guide, lengths, point, traveled);
    traveled = hit.traveled;
    return hit.point;
  });
}

function smoothCourse(centers: readonly [number, number][]): [number, number][] {
  let current = centers.map((center) => [center[0], center[1]] as [number, number]);
  for (let pass = 0; pass < 3; pass += 1) {
    const previous = current;
    current = previous.map((_, index) => smoothCoursePoint(previous, index));
  }
  const last = centers.length - 1;
  current[0] = [centers[0][0], centers[0][1]];
  current[last] = [centers[last][0], centers[last][1]];
  return current;
}

function smoothCoursePoint(centers: readonly [number, number][], index: number): [number, number] {
  if (index === 0 || index === centers.length - 1) return [centers[index][0], centers[index][1]];
  let east = 0;
  let north = 0;
  let weight = 0;
  for (let offset = -COURSE_SMOOTH_RADIUS; offset <= COURSE_SMOOTH_RADIUS; offset += 1) {
    const sample = centers[clamp(index + offset, 0, centers.length - 1)];
    const sampleWeight = COURSE_SMOOTH_RADIUS + 1 - Math.abs(offset);
    if (!sample) continue;
    east += sample[0] * sampleWeight;
    north += sample[1] * sampleWeight;
    weight += sampleWeight;
  }
  return [east / weight, north / weight];
}

function courseLengths(guide: readonly [number, number][]): number[] {
  const lengths = [0];
  for (let index = 1; index < guide.length; index += 1) {
    const previous = guide[index - 1] ?? guide[0];
    const current = guide[index] ?? previous;
    lengths.push((lengths[index - 1] ?? 0) + Math.hypot(current[0] - previous[0], current[1] - previous[1]));
  }
  return lengths;
}

function projectCourse(
  guide: readonly [number, number][],
  lengths: readonly number[],
  point: [number, number],
  minTraveled: number,
): { point: [number, number]; traveled: number } {
  let bestDistance = Number.POSITIVE_INFINITY;
  let best = { point: [point[0], point[1]] as [number, number], traveled: minTraveled };
  for (let index = 0; index < guide.length - 1; index += 1) {
    const origin = guide[index];
    const dest = guide[index + 1];
    const start = lengths[index] ?? 0;
    const end = lengths[index + 1] ?? start;
    if (!origin || !dest || end < minTraveled) continue;
    const hit = projectSegment(origin, dest, point);
    const traveled = start + (end - start) * hit.t;
    if (traveled + 1e-9 < minTraveled || hit.distance >= bestDistance) continue;
    bestDistance = hit.distance;
    best = { point: hit.point, traveled };
  }
  return best;
}

function projectSegment(
  origin: [number, number],
  dest: [number, number],
  point: [number, number],
): { t: number; point: [number, number]; distance: number } {
  const east = dest[0] - origin[0];
  const north = dest[1] - origin[1];
  const length = east * east + north * north;
  if (length < 1e-12) {
    return { t: 0, point: [origin[0], origin[1]], distance: Math.hypot(point[0] - origin[0], point[1] - origin[1]) };
  }
  const t = clamp(((point[0] - origin[0]) * east + (point[1] - origin[1]) * north) / length, 0, 1);
  const projected: [number, number] = [origin[0] + east * t, origin[1] + north * t];
  return { t, point: projected, distance: Math.hypot(point[0] - projected[0], point[1] - projected[1]) };
}

function pathCourse(frames: readonly MapReplayFrame[], index: number): number {
  const from = frames[Math.max(0, index - DRONE_COURSE_SPAN)];
  const to = frames[Math.min(frames.length - 1, index + DRONE_COURSE_SPAN)];
  if (!from || !to) return 0;
  const east = to.camera.center[0] - from.camera.center[0];
  const north = to.camera.center[1] - from.camera.center[1];
  if (Math.hypot(east, north) < 1e-8) return from.camera.bearing;
  return wrapBearing(Math.atan2(east, north) * (180 / Math.PI));
}

function smoothstep(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const ROUTE_MARK_SPACING_KM = 40;

export function replayRouteMarks(
  centers: readonly [number, number][],
  spacingKm = ROUTE_MARK_SPACING_KM,
): [number, number][] {
  const first = centers[0];
  if (!first) return [];
  const spacing = routeMarkSpacing(centers, spacingKm);
  const marks: [number, number][] = [[first[0], first[1]]];
  let since = 0;
  for (let index = 1; index < centers.length; index += 1) {
    const previous = centers[index - 1] ?? first;
    const current = centers[index] ?? previous;
    since += kilometersBetween(previous, current);
    const atEnd = index === centers.length - 1;
    if (!atEnd && since < spacing) continue;
    const point: [number, number] = [current[0], current[1]];
    const kept = marks[marks.length - 1];
    if (atEnd && since < spacing * 0.35 && kept && marks.length > 1) marks[marks.length - 1] = point;
    else if (!kept || kept[0] !== point[0] || kept[1] !== point[1]) marks.push(point);
    since = 0;
  }
  return marks;
}

function routeMarkSpacing(centers: readonly [number, number][], spacingKm: number): number {
  let total = 0;
  for (let index = 1; index < centers.length; index += 1) {
    const previous = centers[index - 1];
    const current = centers[index];
    if (!previous || !current) continue;
    total += kilometersBetween(previous, current);
  }
  if (total >= spacingKm * 3) return spacingKm;
  return Math.min(spacingKm, Math.max(total / 8, 0.08));
}

export function activeReplayMark(marks: readonly [number, number][], center: [number, number]): number {
  let best = -1;
  let bestKm = Number.POSITIVE_INFINITY;
  for (let index = 0; index < marks.length; index += 1) {
    const mark = marks[index];
    if (!mark) continue;
    const distance = kilometersBetween(mark, center);
    if (distance < bestKm) {
      bestKm = distance;
      best = index;
    }
  }
  return best;
}

function kilometersBetween(from: readonly [number, number], to: readonly [number, number]): number {
  const lat1 = (from[1] * Math.PI) / 180;
  const lat2 = (to[1] * Math.PI) / 180;
  const dLat = lat2 - lat1;
  const dLng = ((to[0] - from[0]) * Math.PI) / 180;
  const chord = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
}

export function storyboardMotionMs(previous: MapReplayFrame | null, frame: MapReplayFrame): number {
  if (!previous) return 0;
  if (isSameMapCamera(previous.camera, frame.camera)) return 0;
  const gap = frame.at - previous.at;
  if (!Number.isFinite(gap) || gap < 50) return 0;
  return Math.min(gap, MAX_STORYBOARD_MOTION_MS);
}

export async function applyMapReplayFrame(
  session: MapSession,
  frame: MapReplayFrame,
  previous: MapReplayFrame | null = null,
  easing: MapCameraMotion = 'linear',
): Promise<void> {
  const duration = storyboardMotionMs(previous, frame);
  await session.dispatch({
    type: 'camera.move',
    camera: cloneMapCamera(frame.camera),
    immediate: duration <= 0,
    ...(duration > 0 ? { duration, easing } : {}),
  });
  await session.dispatch({ type: 'viewport.set', viewport: frame.viewport });
  await removeMissingLayers(session, frame);
  for (const layer of Object.values(frame.layers)) {
    await session.dispatch({ type: 'layer.upsert', layer: { ...layer } });
  }
  if (frame.selection) {
    await session.dispatch({
      type: 'selection.select',
      id: frame.selection.id,
      kind: frame.selection.kind,
      coordinates: frame.selection.coordinates,
      properties: frame.selection.properties,
    });
  } else {
    await session.dispatch({ type: 'selection.clear' });
  }
  await session.dispatch({ type: 'theme.set', theme: frame.theme });
}

async function removeMissingLayers(session: MapSession, frame: MapReplayFrame): Promise<void> {
  for (const id of Object.keys(session.getState().layers)) {
    if (frame.layers[id]) continue;
    await session.getRuntime().execute({ type: 'layer.remove', id }, { source: 'ui' });
  }
}
