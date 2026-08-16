/**
 * Pure Doppler map helpers — no Trustbase imports (safe for unit tests).
 */

import { randomBytes, randomUUID } from 'node:crypto';
import { DOPPLER_MAP_SCHEMA } from './types/doppler-map-v1.js';
import type { CorioMapV1 } from './types/doppler-map-v1.js';
import { normalizeCorioMapId } from './constants.js';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(length = 6): string {
  const bytes = randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += INVITE_ALPHABET[bytes[i]! % INVITE_ALPHABET.length];
  }
  return code;
}

export function newCorioMapId(): string {
  return randomUUID();
}

export type MapStopInput = {
  id?: string;
  order?: number;
  label: string;
  lat: number;
  lng: number;
  placeRef?: CorioMapV1['stops'][number]['placeRef'];
  notes?: string;
  matchReason?: string;
};

export function normalizeMapStops(stops: MapStopInput[]): CorioMapV1['stops'] {
  return stops
    .map((stop, index) => ({
      id: stop.id?.trim() || `stop-${index + 1}`,
      order: stop.order ?? index,
      label: stop.label.trim(),
      lat: stop.lat,
      lng: stop.lng,
      ...(stop.placeRef ? { placeRef: stop.placeRef } : {}),
      ...(stop.notes?.trim() ? { notes: stop.notes.trim() } : {}),
      ...(stop.matchReason?.trim() ? { matchReason: stop.matchReason.trim() } : {}),
    }))
    .sort((a, b) => a.order - b.order)
    .map((stop, index) => ({ ...stop, order: index }));
}

export function buildCorioMapV1(input: {
  mapId?: string;
  title: string;
  summary?: string;
  presentation: CorioMapV1['presentation'];
  stops: MapStopInput[];
  route?: CorioMapV1['route'];
  createdAt?: string;
}): CorioMapV1 {
  const now = new Date().toISOString();
  const mapId = normalizeCorioMapId(input.mapId ?? newCorioMapId());
  return {
    schema: DOPPLER_MAP_SCHEMA,
    mapId,
    title: input.title.trim(),
    ...(input.summary?.trim() ? { summary: input.summary.trim() } : {}),
    presentation: input.presentation,
    stops: normalizeMapStops(input.stops),
    ...(input.route ? { route: input.route } : {}),
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
}
