import type { MapReplayTrack } from '../../types/replay';
import { readMapReplayTrack, trackAlongLine } from '../../utils/replay';

export type UsRoute = {
  name: string;
  color: string;
  from: [number, number];
  to: [number, number];
};

export const US_ROUTES: readonly UsRoute[] = [
  { name: 'Los Angeles → San Francisco', color: '#2563eb', from: [-118.2437, 34.0522], to: [-122.4194, 37.7749] },
  { name: 'New York → Washington', color: '#0f766e', from: [-74.006, 40.7128], to: [-77.0369, 38.9072] },
  { name: 'Chicago → St. Louis', color: '#b45309', from: [-87.6298, 41.8781], to: [-90.1994, 38.627] },
  { name: 'Seattle → Portland', color: '#7c3aed', from: [-122.3321, 47.6062], to: [-122.6765, 45.5152] },
  { name: 'Dallas → Houston', color: '#be123c', from: [-96.797, 32.7767], to: [-95.3698, 29.7604] },
  { name: 'Miami → Orlando', color: '#0369a1', from: [-80.1918, 25.7617], to: [-81.3792, 28.5383] },
  { name: 'Denver → Salt Lake City', color: '#4d7c0f', from: [-104.9903, 39.7392], to: [-111.891, 40.7608] },
  { name: 'Atlanta → Nashville', color: '#c2410c', from: [-84.388, 33.749], to: [-86.7816, 36.1627] },
  { name: 'Phoenix → Las Vegas', color: '#4338ca', from: [-112.074, 33.4484], to: [-115.1398, 36.1699] },
  { name: 'Minneapolis → Milwaukee', color: '#0e7490', from: [-93.265, 44.9778], to: [-87.9065, 43.0389] },
];

export const STREET_DIP_ROUTE = 'San Francisco street dip';

const STREET_BEARING = 231;
const DIP_MS = 12_000;

const DIP_KEYS = [
  { at: 0, center: [-122.401, 37.789] as [number, number], zoom: 11.6, pitch: 20 },
  { at: 0.22, center: [-122.4052, 37.7858] as [number, number], zoom: 15.4, pitch: 60 },
  { at: 0.4, center: [-122.4066, 37.7847] as [number, number], zoom: 17.4, pitch: 74 },
  { at: 0.7, center: [-122.4114, 37.781] as [number, number], zoom: 17.4, pitch: 74 },
  { at: 0.86, center: [-122.413, 37.7796] as [number, number], zoom: 14.4, pitch: 40 },
  { at: 1, center: [-122.4085, 37.7842] as [number, number], zoom: 11.8, pitch: 22 },
];

export function streetDipTrack(): MapReplayTrack {
  const steps = 48;
  const frames = Array.from({ length: steps + 1 }, (_, index) => {
    const progress = index / steps;
    const shot = dipShotAt(progress);
    const at = Math.round(progress * DIP_MS);
    return {
      at,
      camera: {
        center: shot.center,
        zoom: shot.zoom,
        pitch: shot.pitch,
        bearing: STREET_BEARING,
        at,
      },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
    };
  });
  return readMapReplayTrack({ version: 1, mapId: 'demo', frames });
}

function dipShotAt(progress: number): { center: [number, number]; zoom: number; pitch: number } {
  const first = DIP_KEYS[0];
  if (!first || progress <= first.at) return first;
  for (let index = 1; index < DIP_KEYS.length; index += 1) {
    const next = DIP_KEYS[index];
    const previous = DIP_KEYS[index - 1];
    if (!next || !previous || progress > next.at) continue;
    const span = next.at - previous.at;
    const eased = smoothstep(span === 0 ? 1 : (progress - previous.at) / span);
    return {
      center: [
        previous.center[0] + (next.center[0] - previous.center[0]) * eased,
        previous.center[1] + (next.center[1] - previous.center[1]) * eased,
      ],
      zoom: previous.zoom + (next.zoom - previous.zoom) * eased,
      pitch: previous.pitch + (next.pitch - previous.pitch) * eased,
    };
  }
  return DIP_KEYS[DIP_KEYS.length - 1] ?? first;
}

function smoothstep(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function usRouteTrack(route: UsRoute): MapReplayTrack {
  return trackAlongLine([route.from, route.to], { mapId: 'demo' });
}
