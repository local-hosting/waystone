/**
 * Census tract GEOID → platform H3 r1 cell (centroid assignment from TIGER polygons).
 */

import { latLngToCell } from 'h3-js';
import type { MultiPolygon, Polygon } from 'geojson';
import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { compactH3CellId } from '@local-hosting/waystone/h3';
import { readJson } from '../fs/io.js';
import { geometryCentroidLatLon } from './place-dma-index.js';
import { PLATFORM_H3_RESOLUTION } from '../h3-resolution.js';

export function normalizeTractGeoid(geoid: string): string {
  const trimmed = geoid.trim();
  if (!trimmed || trimmed.length < 10) {
    throw new Error(`tract GEOID must be at least 10 digits, got "${geoid}"`);
  }
  return trimmed.padStart(11, '0').slice(0, 11);
}

type TractFeatureCollection = {
  features?: Array<{
    properties?: { geoid?: string };
    geometry?: Polygon | MultiPolygon;
  }>;
};

export function buildTractToH3R1FromFeatures(
  features: TractFeatureCollection['features'],
  resolution: number = PLATFORM_H3_RESOLUTION,
): Record<string, string> {
  const tractToH3: Record<string, string> = {};

  for (const feature of features ?? []) {
    const rawGeoid = feature?.properties?.geoid?.trim();
    const geometry = feature?.geometry;
    if (!rawGeoid || !geometry) continue;

    const geoid = normalizeTractGeoid(rawGeoid);
    const centroid = geometryCentroidLatLon(geometry);
    if (!centroid) continue;

    const [lat, lon] = centroid;
    tractToH3[geoid] = compactH3CellId(latLngToCell(lat, lon, resolution));
  }

  return tractToH3;
}

export function buildTractToH3R1FromFile(
  tractAllPath: string,
  resolution: number = PLATFORM_H3_RESOLUTION,
): Record<string, string> {
  const collection = readJson<TractFeatureCollection>(tractAllPath);
  return buildTractToH3R1FromFeatures(collection.features, resolution);
}

function assignTractCentroid(
  tractToH3: Record<string, string>,
  geoid: string,
  lat: number,
  lon: number,
  resolution: number,
): void {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  tractToH3[normalizeTractGeoid(geoid)] = compactH3CellId(latLngToCell(lat, lon, resolution));
}

export async function buildTractToH3R1FromGazetteer(
  gazetteerPath: string,
  resolution: number = PLATFORM_H3_RESOLUTION,
): Promise<Record<string, string>> {
  const tractToH3: Record<string, string> = {};
  const lines = createInterface({
    input: createReadStream(gazetteerPath, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  for await (const line of lines) {
    if (!line.trim()) continue;
    if (isHeader) {
      isHeader = false;
      continue;
    }
    const fields = line.split('\t');
    const geoid = fields[1]?.trim();
    const lat = Number(fields[6]?.trim());
    const lon = Number(fields[7]?.trim());
    if (!geoid) continue;
    assignTractCentroid(tractToH3, geoid, lat, lon, resolution);
  }

  return tractToH3;
}

export function buildTractToH3R1FromGazetteerSync(
  gazetteerPath: string,
  resolution: number = PLATFORM_H3_RESOLUTION,
): Record<string, string> {
  const tractToH3: Record<string, string> = {};
  const content = readFileSync(gazetteerPath, 'utf8');
  const rows = content.split(/\r?\n/);
  for (let i = 1; i < rows.length; i += 1) {
    const line = rows[i];
    if (!line.trim()) continue;
    const fields = line.split('\t');
    const geoid = fields[1]?.trim();
    const lat = Number(fields[6]?.trim());
    const lon = Number(fields[7]?.trim());
    if (!geoid) continue;
    assignTractCentroid(tractToH3, geoid, lat, lon, resolution);
  }
  return tractToH3;
}

export function invertTractToH3R1(
  tractToH3: Record<string, string>,
): Record<string, readonly string[]> {
  const byCell = new Map<string, string[]>();

  for (const [geoid, cell] of Object.entries(tractToH3)) {
    const bucket = byCell.get(cell) ?? [];
    bucket.push(geoid);
    byCell.set(cell, bucket);
  }

  const out: Record<string, readonly string[]> = {};
  for (const [cell, geoids] of byCell) {
    geoids.sort();
    out[cell] = geoids;
  }
  return out;
}
