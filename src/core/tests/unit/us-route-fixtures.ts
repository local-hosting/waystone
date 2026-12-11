import type { MapReplayTrack } from '../../types/replay';
import { readMapReplayTrack } from '../../utils/replay';

export type UsRoute = {
  name: string;
  from: [number, number];
  to: [number, number];
};

const SAMPLE_KM = 12;
const STEP_MS = 160;

export const US_ROUTES: readonly UsRoute[] = [
  { name: 'Los Angeles → San Francisco', from: [-118.2437, 34.0522], to: [-122.4194, 37.7749] },
  { name: 'New York → Washington', from: [-74.006, 40.7128], to: [-77.0369, 38.9072] },
  { name: 'Chicago → St. Louis', from: [-87.6298, 41.8781], to: [-90.1994, 38.627] },
  { name: 'Seattle → Portland', from: [-122.3321, 47.6062], to: [-122.6765, 45.5152] },
  { name: 'Dallas → Houston', from: [-96.797, 32.7767], to: [-95.3698, 29.7604] },
  { name: 'Miami → Orlando', from: [-80.1918, 25.7617], to: [-81.3792, 28.5383] },
  { name: 'Denver → Salt Lake City', from: [-104.9903, 39.7392], to: [-111.891, 40.7608] },
  { name: 'Atlanta → Nashville', from: [-84.388, 33.749], to: [-86.7816, 36.1627] },
  { name: 'Phoenix → Las Vegas', from: [-112.074, 33.4484], to: [-115.1398, 36.1699] },
  { name: 'Minneapolis → Milwaukee', from: [-93.265, 44.9778], to: [-87.9065, 43.0389] },
];

export function usRouteTrack(route: UsRoute): MapReplayTrack {
  const steps = Math.max(4, Math.ceil(kmBetween(route.from, route.to) / SAMPLE_KM));
  const bearing = openingBearing(route.from, route.to);
  const frames = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const at = index * STEP_MS;
    return {
      at,
      camera: {
        center: [
          route.from[0] + (route.to[0] - route.from[0]) * t,
          route.from[1] + (route.to[1] - route.from[1]) * t,
        ] as [number, number],
        zoom: 8.4,
        pitch: 48,
        bearing,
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

function kmBetween(from: readonly [number, number], to: readonly [number, number]): number {
  const lat1 = radians(from[1]);
  const lat2 = radians(to[1]);
  const dLat = lat2 - lat1;
  const dLng = radians(to[0] - from[0]);
  const chord = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
}

function openingBearing(from: readonly [number, number], to: readonly [number, number]): number {
  const east = to[0] - from[0];
  const north = to[1] - from[1];
  return Math.round(Math.atan2(east, north) * (180 / Math.PI) * 10) / 10;
}

function radians(degrees: number): number {
  return degrees * Math.PI / 180;
}
