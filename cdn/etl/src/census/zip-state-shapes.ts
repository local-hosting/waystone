/**
 * ZIP centroid → state via TIGER state polygons (replaces loose bounding boxes).
 */

import * as fs from 'fs';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import area from '@turf/area';
import { point } from '@turf/helpers';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { UsStateAbbr } from './zip-to-state.js';

export type StateShapeLookup = {
  code: UsStateAbbr;
  geometry: Polygon | MultiPolygon;
  areaM2: number;
};

export function readStateShapesForZipLookup(statesSrc: string): StateShapeLookup[] {
  const raw = JSON.parse(fs.readFileSync(statesSrc, 'utf8')) as {
    features?: Feature<Polygon | MultiPolygon>[];
  };

  const shapes: StateShapeLookup[] = [];
  for (const feature of raw.features ?? []) {
    const code = String(feature.properties?.stateCode ?? '').toLowerCase();
    const geometry = feature.geometry;
    if (!code || !geometry) continue;
    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') continue;
    shapes.push({
      code,
      geometry,
      areaM2: area(feature),
    });
  }

  shapes.sort((left, right) => left.areaM2 - right.areaM2);
  return shapes;
}

/** Prefer the smallest containing state (DC over MD, PR over ocean, etc.). */
export function stateAbbrFromLatLngWithShapes(
  lat: number,
  lng: number,
  shapes: StateShapeLookup[]
): UsStateAbbr | null {
  const pt = point([lng, lat]);
  for (const shape of shapes) {
    if (booleanPointInPolygon(pt, shape.geometry)) {
      return shape.code;
    }
  }
  return null;
}
