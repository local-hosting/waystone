/**
 * Build state-scoped ZIP catalogs from ZCTA shapes (Node export only).
 */

import * as fs from 'fs';
import type { MultiPolygon, Polygon } from 'geojson';
import { geometryCentroidLatLon } from '../crosswalk/place-dma-index.js';
import { stateAbbrFromLatLng, type UsStateAbbr } from './zip-to-state.js';
import {
  readStateShapesForZipLookup,
  stateAbbrFromLatLngWithShapes,
} from './zip-state-shapes.js';

type ZctaFeature = {
  geometry?: Polygon | MultiPolygon | null;
  properties?: { zip?: string };
};

export function groupZipCodesByStateFromZcta(
  zctaSrc: string,
  zipCodes?: Iterable<string>,
  options?: { statesSrc?: string }
): { byState: Map<UsStateAbbr, string[]>; zipState: Record<string, UsStateAbbr> } {
  const byState = new Map<UsStateAbbr, string[]>();
  const zipState: Record<string, UsStateAbbr> = {};
  const filter = zipCodes ? new Set(zipCodes) : null;
  const stateShapes = options?.statesSrc
    ? readStateShapesForZipLookup(options.statesSrc)
    : null;

  if (!fs.existsSync(zctaSrc)) {
    return { byState, zipState };
  }

  const raw = JSON.parse(fs.readFileSync(zctaSrc, 'utf8')) as { features?: ZctaFeature[] };
  for (const feature of raw.features ?? []) {
    const zip = feature.properties?.zip;
    if (typeof zip !== 'string' || zip.length !== 5) continue;
    if (filter && !filter.has(zip)) continue;
    const geometry = feature.geometry;
    if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue;
    const centroid = geometryCentroidLatLon(geometry);
    if (!centroid) continue;
    const [lat, lng] = centroid;
    const state = stateShapes
      ? stateAbbrFromLatLngWithShapes(lat, lng, stateShapes)
      : stateAbbrFromLatLng(lat, lng);
    if (!state) continue;
    zipState[zip] = state;
    const bucket = byState.get(state) ?? [];
    bucket.push(zip);
    byState.set(state, bucket);
  }

  for (const [state, zips] of byState) {
    zips.sort();
    byState.set(state, zips);
  }

  return { byState, zipState };
}
