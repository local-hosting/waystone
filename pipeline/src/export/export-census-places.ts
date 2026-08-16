/**
 * Export Census place (city/CDP) GeoJSON to Globe CDN.
 *
 * Per-place shards at `/us/place/{state}/{slug}`; state catalogs at
 * `/us/state/{st}/cities-index.json`. Bulk `/us/state/{st}/cities` is opt-in.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { GlobeCdnCountry } from '../../../host/types/globe-cdn.js';
import {
  globeCountryRelPath,
  globePlaceShapeUrl,
  globeStateCitiesCatalogUrl,
} from '../../../host/paths-node.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { assignPlaceSlugs } from './place-slug.js';
import { ensureDir, writeJson } from '../fs/io.js';
import type { CdnPlaceProperties } from '../../adapters/census/tiger/ingest-place.js';
import { writeGeoJsonFeatureShards } from './export-shards.js';
import { placeGeometryBbox, toCdnPlaceFeature, type CdnPlaceFeature } from './place-cdn-feature.js';
import { buildPlaceToDmaIndex, placeDmaKey } from '../georef/place-dma-index.js';
import type { CountyFeature } from '../types/county-feature.js';
import type { DmaRegionMap } from '../georef/dma-region.js';

export type PlaceCatalogEntry = {
  slug: string;
  name: string;
  url: string;
  geoid: string;
  bbox: [number, number, number, number];
};

export type StatePlaceCatalog = {
  state: string;
  entries: PlaceCatalogEntry[];
  featureCount: number;
};

type PlaceFeatureCollection = {
  type: 'FeatureCollection';
  features: CdnPlaceFeature[];
};

function readStatePlaceCollection(stateCode: string, placesSrc: string): PlaceFeatureCollection | null {
  const filePath = path.join(placesSrc, stateCode, 'all.json');
  if (!fs.existsSync(filePath)) return null;
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PlaceFeatureCollection;
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features)) return null;
  return raw;
}

function listStateCodes(placesSrc: string): string[] {
  if (!fs.existsSync(placesSrc)) return [];
  return fs
    .readdirSync(placesSrc, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name.toLowerCase())
    .sort();
}

function annotateSlugs(features: CdnPlaceFeature[]): CdnPlaceFeature[] {
  const slugByIndex = assignPlaceSlugs(
    features.map((feature) => ({
      name: feature.properties.name,
      placefp: feature.properties.placefp,
    }))
  );

  return features.map((feature, index) => ({
    ...feature,
    properties: {
      ...feature.properties,
      slug: slugByIndex.get(index) ?? feature.properties.slug,
    },
  }));
}

function bboxIntersectsViewport(
  bbox: [number, number, number, number],
  west: number,
  south: number,
  east: number,
  north: number
): boolean {
  return bbox[0] <= east && bbox[2] >= west && bbox[1] <= north && bbox[3] >= south;
}

export function exportCensusPlaces(options: {
  placesSrc?: string;
  destRoot: string;
  country?: GlobeCdnCountry;
  dryRun?: boolean;
  /** Write per-state bulk FeatureCollection (legacy map layers). Default false. */
  writeBulk?: boolean;
  countyFeatures?: CountyFeature[];
  dmaRegionBySlug?: DmaRegionMap;
}): { stateCatalogs: StatePlaceCatalog[]; totalPlaces: number; shardCount: number } {
  const placesSrc = options.placesSrc ?? censusAdapterPaths.places;
  const destRoot = options.destRoot;
  const country = options.country ?? 'us';
  const dryRun = options.dryRun ?? false;
  const writeBulk = options.writeBulk ?? false;
  const stateCatalogs: StatePlaceCatalog[] = [];
  let totalPlaces = 0;
  let shardCount = 0;

  for (const stateCode of listStateCodes(placesSrc)) {
    const collection = readStatePlaceCollection(stateCode, placesSrc);
    if (!collection || collection.features.length === 0) continue;

    const annotated = annotateSlugs(collection.features);
    const placeToDma =
      options.countyFeatures && options.dmaRegionBySlug
        ? buildPlaceToDmaIndex(
            options.countyFeatures,
            annotated.map((feature) => ({
              state: stateCode,
              slug: feature.properties.slug ?? '',
              geometry: feature.geometry,
            })),
            options.dmaRegionBySlug
          )
        : {};
    const features = annotated.map((feature) => {
      const slug = feature.properties.slug ?? '';
      return toCdnPlaceFeature(feature, placeToDma[placeDmaKey(stateCode, slug)]);
    });
    const entries: PlaceCatalogEntry[] = [];

    for (const feature of features) {
      const slug = feature.properties.slug!;
      const bbox = placeGeometryBbox(feature.geometry);
      if (!bbox) continue;
      entries.push({
        slug,
        name: feature.properties.name,
        geoid: feature.properties.geoid,
        url: globePlaceShapeUrl(stateCode, slug, country),
        bbox,
      });
    }
    entries.sort((a, b) => a.slug.localeCompare(b.slug));

    if (!dryRun) {
      const stateDir = path.join(destRoot, globeCountryRelPath(country, 'state', stateCode));
      const placeShardDir = path.join(destRoot, globeCountryRelPath(country, 'place', stateCode));
      ensureDir(stateDir);
      ensureDir(placeShardDir);

      shardCount += writeGeoJsonFeatureShards(placeShardDir, features, (properties) => {
        const slug = properties?.slug;
        return typeof slug === 'string' && slug.length > 0 ? slug : undefined;
      });

      if (writeBulk) {
        writeJson(path.join(stateDir, 'cities'), {
          type: 'FeatureCollection',
          features,
        });
      }

      writeJson(path.join(stateDir, 'cities-index.json'), {
        version: 2,
        country,
        state: stateCode,
        label: `${stateCode.toUpperCase()} places`,
        count: entries.length,
        shardPattern: `/${country}/place/{state}/{slug}`,
        index: globeStateCitiesCatalogUrl(stateCode, country),
        entries,
      });
    }

    stateCatalogs.push({ state: stateCode, entries, featureCount: entries.length });
    totalPlaces += entries.length;
  }

  return { stateCatalogs, totalPlaces, shardCount };
}

/** Filter catalog entries to those intersecting a map viewport (west, south, east, north). */
export function filterPlaceCatalogEntriesForViewport(
  entries: PlaceCatalogEntry[],
  west: number,
  south: number,
  east: number,
  north: number
): PlaceCatalogEntry[] {
  return entries.filter((entry) => bboxIntersectsViewport(entry.bbox, west, south, east, north));
}
