import * as fs from 'fs';
import * as path from 'path';
import type { GlobeCdnCatalogIndex } from '@corio-platforms/globe-static/types';
import {
  canonicalVenueH3CellId,
  globeVenueH3CellUrl,
  globeVenueTypeBrowseUrl,
} from '@corio-platforms/globe-static/paths/node';
import { writeJson } from '../fs/io.js';
import { cellToLatLng } from 'h3-js';
import { VENUE_H3_RESOLUTION } from './redact-public-venue.js';

export type VenueH3CellSet = {
  version: 1;
  type: string;
  resolution: number;
  count: number;
  cells: string[];
};

export type VenueH3Atom = GeoJSON.FeatureCollection;

export function buildVenueH3AtomFeatures(h3: string, types: string[]): GeoJSON.Feature[] {
  const cell = canonicalVenueH3CellId(h3);
  const [lat, lng] = cellToLatLng(cell);
  return [...types]
    .sort()
    .map((type) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: { h3: cell, type },
    }));
}

export function buildVenueH3Atom(h3: string, types: string[]): VenueH3Atom {
  return {
    type: 'FeatureCollection',
    features: buildVenueH3AtomFeatures(h3, types),
  };
}

export function writeCatalogIndex(
  destRoot: string,
  relPath: string,
  label: string,
  entries: GlobeCdnCatalogIndex['entries']
): number {
  const index: GlobeCdnCatalogIndex = {
    version: 1,
    label,
    count: entries.length,
    entries: entries.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  const filePath = path.join(destRoot, `${relPath}.json`);
  writeJson(filePath, index);
  return fs.statSync(filePath).size;
}

export function writeVenueH3CellSet(
  destRoot: string,
  relPath: string,
  type: string,
  cells: string[]
): number {
  const payload: VenueH3CellSet = {
    version: 1,
    type,
    resolution: VENUE_H3_RESOLUTION,
    count: cells.length,
    cells: cells.sort(),
  };
  const filePath = path.join(destRoot, `${relPath}.json`);
  writeJson(filePath, payload);
  return fs.statSync(filePath).size;
}

/** Extensionless JSON atom on disk; `.json` suffix is a JSON opt-in alias (see globeVenueH3CellUrl). */
export function writeVenueH3Atom(destRoot: string, h3: string, types: string[]): number {
  const rel = globeVenueH3CellUrl(h3).replace(/^\//, '').replace(/\.json$/, '');
  const filePath = path.join(destRoot, rel);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const payload = buildVenueH3Atom(h3, types);
  fs.writeFileSync(filePath, `${JSON.stringify(payload)}\n`, 'utf8');
  return fs.statSync(filePath).size;
}

export function buildTypeCellCatalogEntries(
  type: string,
  cells: string[]
): GlobeCdnCatalogIndex['entries'] {
  return cells.map((h3) => ({
    slug: h3,
    name: h3,
    url: globeVenueH3CellUrl(h3),
    index: globeVenueH3CellUrl(h3),
  }));
}

export function buildTypeCatalogEntry(
  type: string,
  cellCount: number,
  bytes: number
): GlobeCdnCatalogIndex['entries'][number] {
  const browse = globeVenueTypeBrowseUrl(type);
  return {
    slug: type,
    name: type,
    url: browse,
    index: browse,
    bytes,
  };
}
