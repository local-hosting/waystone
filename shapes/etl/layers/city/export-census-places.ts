/**
 * Export Census place (city/CDP) GeoJSON to Globe CDN.
 *
 * Per-city shards under `/country/{cc}/…/city/{slug}`; state catalogs at
 * `/us/state/{st}/city/index.json` (legacy `cities-index.json` copy). Bulk `/us/state/{st}/cities` is opt-in.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { GlobeCountry } from '../../../app/types/globe.js';
import {
  globeCountryRelPath,
  globePlaceShapeUrl,
  globeStateCityCatalogUrl,
} from '../../../app/paths-node.js';
import { canadaDivisionKind } from '../../adapters/canada/provinces.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { assignPlaceSlugs } from './place-slug.js';
import { ensureDir, isDestOlderThan, writeJson, writeJsonIfStale } from '../../src/fs/io.js';
import type { CdnPlaceProperties } from '../../../app/types/place-properties.js';
import { writeGeoJsonFeatureShards } from '../cell/export-shards.js';
import { placeGeometryBbox, toCdnPlaceFeature, type CdnPlaceFeature } from './place-cdn-feature.js';
import { buildPlaceToDmaIndex, placeDmaKey } from '../../src/crosswalk/place-dma-index.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import type { DmaRegionMap } from '../../src/crosswalk/dma-region.js';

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

/** True when at least one state has ingested place GeoJSON under places/{code}/all.json. */
export function hasUsPlacesIngest(placesSrc?: string): boolean {
  const root = placesSrc ?? censusAdapterPaths.places;
  return listStateCodes(root).some((stateCode) =>
    fs.existsSync(path.join(root, stateCode, 'all.json'))
  );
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
  country?: GlobeCountry;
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
  let shardSkipped = 0;

  for (const stateCode of listStateCodes(placesSrc)) {
    const sourcePath = path.join(placesSrc, stateCode, 'all.json');
    const collection = readStatePlaceCollection(stateCode, placesSrc);
    if (!collection || collection.features.length === 0) continue;
    const sourceMtimeMs = fs.statSync(sourcePath).mtimeMs;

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
      const adminRelSegments =
        country === 'ca'
          ? [canadaDivisionKind(stateCode), stateCode]
          : ['state', stateCode];
      const adminDir = path.join(destRoot, globeCountryRelPath(country, ...adminRelSegments));
      const cityShardDir = path.join(adminDir, 'city');
      ensureDir(adminDir);
      ensureDir(cityShardDir);

      const shardResult = writeGeoJsonFeatureShards(
        cityShardDir,
        features,
        (properties) => {
          const slug = properties?.slug;
          return typeof slug === 'string' && slug.length > 0 ? slug : undefined;
        },
        { sourceMtimeMs }
      );
      shardCount += shardResult.written;
      shardSkipped += shardResult.skipped;

      if (writeBulk && isDestOlderThan(path.join(adminDir, 'cities'), sourceMtimeMs)) {
        writeJson(path.join(adminDir, 'cities'), {
          type: 'FeatureCollection',
          features,
        });
      }

      const catalogPayload = {
        version: 2,
        country,
        state: stateCode,
        label: `${stateCode.toUpperCase()} cities`,
        count: entries.length,
        shardPattern: country === 'ca' ? '/country/ca/{province|territory}/{code}/city/{slug}' : '/country/us/state/{state}/city/{slug}',
        index: globeStateCityCatalogUrl(stateCode, country),
        entries,
      };
      const cityCatalogDir = path.join(adminDir, 'city');
      ensureDir(cityCatalogDir);
      writeJsonIfStale(path.join(cityCatalogDir, 'index.json'), catalogPayload, sourceMtimeMs);
      if (country !== 'ca') {
        writeJsonIfStale(path.join(adminDir, 'cities-index.json'), catalogPayload, sourceMtimeMs);
      }
    }

    stateCatalogs.push({ state: stateCode, entries, featureCount: entries.length });
    totalPlaces += entries.length;
  }

  if (shardSkipped > 0) {
    console.log(`  ${shardSkipped.toLocaleString()} place shards preserved (source unchanged)`);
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
