/**
 * ZIP codes overlapping a Nielsen DMA polygon (via H3 r5 + zip-h3 index).
 */

import * as path from 'node:path';
import { polygonToH3 } from '@doppler-group/geokit';
import { latLngToCell } from 'h3-js';
import { readJsonFile } from '../ingest/io.js';
import { NIELSEN_DIR, ZIP_H3_INDEX } from '../repo-paths.js';

import { H3_ZIP_INDEX_RESOLUTION } from '../h3-resolution.js';

/** Native zip-h3-index is r5; roll up to platform r1 in buildDmaCatalog via zipToH3ParentCell. */
const H3_RES = H3_ZIP_INDEX_RESOLUTION;

type GeoPolygon = { type: 'Polygon'; coordinates: number[][][] };
type GeoMultiPolygon = { type: 'MultiPolygon'; coordinates: number[][][][] };
type MarketFile = { geometry: GeoPolygon | GeoMultiPolygon };
type H3ZipIndex = Record<string, string[]>;

export function toZip5(zip: string): string | null {
  const digits = String(zip).replace(/\D/g, '');
  if (!digits) return null;
  const five = digits.slice(0, 5).padStart(5, '0');
  return /^\d{5}$/.test(five) ? five : null;
}

function addVertexCells(geometry: GeoPolygon | GeoMultiPolygon, cells: Set<string>): void {
  const rings =
    geometry.type === 'Polygon'
      ? [geometry.coordinates[0]]
      : geometry.coordinates.map((poly) => poly[0]).filter(Boolean);
  for (const ring of rings) {
    const step = Math.max(1, Math.floor(ring.length / 8));
    for (let i = 0; i < ring.length; i += step) {
      const [lng, lat] = ring[i];
      try {
        cells.add(latLngToCell(lat, lng, H3_RES));
      } catch {
        // ignore bad coordinates
      }
    }
  }
}

export function zipsForDmaGeometry(
  geometry: GeoPolygon | GeoMultiPolygon,
  index: H3ZipIndex
): Set<string> {
  const cells = new Set<string>();
  try {
    if (geometry.type === 'Polygon') {
      for (const cell of polygonToH3(geometry as Parameters<typeof polygonToH3>[0], H3_RES)) {
        cells.add(cell);
      }
    } else {
      for (const poly of geometry.coordinates) {
        const polygon: GeoPolygon = { type: 'Polygon', coordinates: poly };
        for (const cell of polygonToH3(polygon as Parameters<typeof polygonToH3>[0], H3_RES)) {
          cells.add(cell);
        }
      }
    }
  } catch {
    // fall through to vertex cells
  }
  addVertexCells(geometry, cells);

  const zips = new Set<string>();
  for (const cell of cells) {
    const list = index[cell];
    if (!list) continue;
    for (const z of list) {
      const normalized = toZip5(z);
      if (normalized) zips.add(normalized);
    }
  }
  return zips;
}

export function zipsForDmaSlug(slug: string, index?: H3ZipIndex): Set<string> {
  const marketPath = path.join(NIELSEN_DIR, `${slug}.json`);
  const market = readJsonFile<MarketFile>(marketPath);
  const zipIndex = index ?? readJsonFile<H3ZipIndex>(ZIP_H3_INDEX);
  return zipsForDmaGeometry(market.geometry, zipIndex);
}

export function allZipsFromIndex(index: H3ZipIndex): string[] {
  const zips = new Set<string>();
  for (const list of Object.values(index)) {
    for (const z of list) {
      const zip = toZip5(z);
      if (zip) zips.add(zip);
    }
  }
  return [...zips].sort();
}
