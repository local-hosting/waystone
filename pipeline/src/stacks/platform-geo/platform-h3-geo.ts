/**
 * GeoJSON layer lockers per H3 cell — separate from census attrs.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  coordinatesToH3,
  h3ToPolygon,
} from '@doppler-group/geokit';
import { compactH3CellId, expandH3CellId } from '../../lockers/index.js';
import { GEOREF_BUILD, H3_RES_CELL, PLATFORM_H3_BUILD, PLATFORM_LOCKER_MAX_BYTES } from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import type { CountyFeature } from '../../types/county-feature.js';
import { geoLockerName } from './platform-h3-names.js';

export type PlatformGeoH3Payload = {
  layer: 'h3';
  cell: string;
  cellResolution: number;
  feature: Feature<Polygon>;
};

export type PlatformGeoCountiesPayload = {
  layer: 'counties';
  cell: string;
  cellResolution: number;
  featureCollection: FeatureCollection<Polygon | MultiPolygon>;
};

function featureCentroidLatLng(
  geometry: Polygon | MultiPolygon
): [number, number] | null {
  if (geometry.type === 'Polygon') {
    const ring = geometry.coordinates[0];
    if (!ring?.length) return null;
    let latSum = 0;
    let lngSum = 0;
    let n = 0;
    for (const [lng, lat] of ring) {
      latSum += lat;
      lngSum += lng;
      n++;
    }
    return n ? [latSum / n, lngSum / n] : null;
  }
  const first = geometry.coordinates[0]?.[0];
  if (!first?.length) return null;
  let latSum = 0;
  let lngSum = 0;
  for (const [lng, lat] of first) {
    latSum += lat;
    lngSum += lng;
  }
  return [latSum / first.length, lngSum / first.length];
}

export function buildPlatformH3GeoLayers(censusCells: Set<string>): {
  h3Lockers: number;
  countyLockers: number;
  maxGeoBytes: number;
  overMaxBytes: number;
} {
  const geoRoot = path.join(PLATFORM_H3_BUILD, 'geo');
  const h3Dir = path.join(geoRoot, 'h3');
  const countiesDir = path.join(geoRoot, 'counties');
  ensureDir(h3Dir);
  ensureDir(countiesDir);

  let maxGeoBytes = 0;
  let overMaxBytes = 0;
  let h3Lockers = 0;
  let countyLockers = 0;

  const countiesByCell = new Map<string, CountyFeature[]>();

  const countiesPath = path.join(GEOREF_BUILD, 'shapes/counties/all.json');
  if (fs.existsSync(countiesPath)) {
    const { features } = readJson<{ features: CountyFeature[] }>(countiesPath);
    const toCell = coordinatesToH3(H3_RES_CELL);
    for (const feat of features) {
      const centroid = featureCentroidLatLng(feat.geometry);
      if (!centroid) continue;
      const [lat, lng] = centroid;
      const cell = compactH3CellId(toCell([lat, lng]));
      let list = countiesByCell.get(cell);
      if (!list) {
        list = [];
        countiesByCell.set(cell, list);
      }
      list.push(feat);
    }
  }

  for (const cell of censusCells) {
    const full = expandH3CellId(cell);
    const polygon = h3ToPolygon(full);
    if (polygon) {
      const h3Payload: PlatformGeoH3Payload = {
        layer: 'h3',
        cell,
        cellResolution: H3_RES_CELL,
        feature: {
          type: 'Feature',
          properties: { cell },
          geometry: polygon,
        },
      };
      const h3Bytes = Buffer.byteLength(JSON.stringify(h3Payload));
      maxGeoBytes = Math.max(maxGeoBytes, h3Bytes);
      if (h3Bytes > PLATFORM_LOCKER_MAX_BYTES) overMaxBytes++;
      writeJson(path.join(h3Dir, `${cell}.json`), h3Payload);
      h3Lockers++;
    }

    const countyFeatures = countiesByCell.get(cell);
    if (countyFeatures?.length) {
      const countiesPayload: PlatformGeoCountiesPayload = {
        layer: 'counties',
        cell,
        cellResolution: H3_RES_CELL,
        featureCollection: {
          type: 'FeatureCollection',
          features: countyFeatures,
        },
      };
      const countyBytes = Buffer.byteLength(JSON.stringify(countiesPayload));
      maxGeoBytes = Math.max(maxGeoBytes, countyBytes);
      if (countyBytes > PLATFORM_LOCKER_MAX_BYTES) overMaxBytes++;
      writeJson(path.join(countiesDir, `${cell}.json`), countiesPayload);
      countyLockers++;
    }
  }

  return { h3Lockers, countyLockers, maxGeoBytes, overMaxBytes };
}

export function listGeoLockerNames(censusCells: Iterable<string>): string[] {
  const names: string[] = [];
  for (const cell of censusCells) {
    names.push(geoLockerName('h3', cell));
    const countyPath = path.join(PLATFORM_H3_BUILD, 'geo/counties', `${cell}.json`);
    if (fs.existsSync(countyPath)) {
      names.push(geoLockerName('counties', cell));
    }
  }
  return names;
}
