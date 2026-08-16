/**
 * Shard national GeoJSON FeatureCollections into platform-geo locker buckets.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  polygonCentroid,
  resolvePointToFeatureProperty,
  type LatLon,
} from '@corio-platforms/geokit';
import type { CountyFeature } from '../../types/county-feature.js';

export const FIPS_TO_STATE: Record<string, string> = {
  '01': 'al',
  '02': 'ak',
  '04': 'az',
  '05': 'ar',
  '06': 'ca',
  '08': 'co',
  '09': 'ct',
  '10': 'de',
  '11': 'dc',
  '12': 'fl',
  '13': 'ga',
  '15': 'hi',
  '16': 'id',
  '17': 'il',
  '18': 'in',
  '19': 'ia',
  '20': 'ks',
  '21': 'ky',
  '22': 'la',
  '23': 'me',
  '24': 'md',
  '25': 'ma',
  '26': 'mi',
  '27': 'mn',
  '28': 'ms',
  '29': 'mo',
  '30': 'mt',
  '31': 'ne',
  '32': 'nv',
  '33': 'nh',
  '34': 'nj',
  '35': 'nm',
  '36': 'ny',
  '37': 'nc',
  '38': 'nd',
  '39': 'oh',
  '40': 'ok',
  '41': 'or',
  '42': 'pa',
  '44': 'ri',
  '45': 'sc',
  '46': 'sd',
  '47': 'tn',
  '48': 'tx',
  '49': 'ut',
  '50': 'vt',
  '51': 'va',
  '53': 'wa',
  '54': 'wv',
  '55': 'wi',
  '56': 'wy',
  '72': 'pr',
};

type PolyFeature = Feature<Polygon | MultiPolygon>;

export function asFeatureCollection(input: unknown): FeatureCollection {
  if (!input || typeof input !== 'object') {
    throw new Error('Expected GeoJSON object');
  }
  const obj = input as Record<string, unknown>;
  if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    return obj as unknown as FeatureCollection;
  }
  if (obj.type === 'Feature' && obj.geometry) {
    return { type: 'FeatureCollection', features: [obj as unknown as Feature] };
  }
  throw new Error('Expected FeatureCollection or Feature');
}

function featureCentroidLatLon(feature: PolyFeature): LatLon | null {
  const geom = feature.geometry;
  if (!geom) return null;
  if (geom.type === 'Polygon') {
    return polygonCentroid(geom);
  }
  if (geom.type === 'MultiPolygon' && geom.coordinates[0]) {
    return polygonCentroid({ type: 'Polygon', coordinates: geom.coordinates[0] });
  }
  return null;
}

function propString(props: Record<string, unknown> | null, keys: string[]): string | null {
  if (!props) return null;
  for (const key of keys) {
    const raw = props[key];
    if (raw == null) continue;
    const s = String(raw).trim();
    if (s.length > 0) return s;
  }
  return null;
}

export function tractBucketId(props: Record<string, unknown> | null): string | null {
  const geoid = propString(props, ['GEOID', 'GEOID20', 'geoid']);
  if (geoid && /^\d{5,11}$/.test(geoid)) {
    return geoid.slice(0, 5);
  }
  const state = propString(props, ['STATEFP', 'STATEFP20', 'statefp'])?.padStart(2, '0');
  const county = propString(props, ['COUNTYFP', 'COUNTYFP20', 'countyfp'])?.padStart(3, '0');
  if (state && county) return `${state}${county}`;
  const fips = propString(props, ['fips', 'FIPS', 'countyFips']);
  if (fips && /^\d{5}$/.test(fips)) return fips;
  return null;
}

export function zctaBucketId(
  feature: PolyFeature,
  counties: CountyFeature[]
): string | null {
  const props = feature.properties ?? {};
  const direct = propString(props, ['state', 'STUSPS', 'stusps', 'STATE']);
  if (direct) return direct.toLowerCase();

  const stateFips = propString(props, ['STATEFP', 'STATEFP20', 'statefp']);
  if (stateFips) {
    const abbr = FIPS_TO_STATE[stateFips.padStart(2, '0')];
    if (abbr) return abbr;
  }

  const centroid = featureCentroidLatLon(feature);
  if (!centroid) return null;
  const countyFips = resolvePointToFeatureProperty(
    [centroid[1], centroid[0]],
    counties,
    'fips'
  );
  if (!countyFips) return null;
  return FIPS_TO_STATE[String(countyFips).slice(0, 2)] ?? null;
}

export function shardFeatures(
  features: PolyFeature[],
  bucketFor: (feature: PolyFeature) => string | null
): Map<string, PolyFeature[]> {
  const buckets = new Map<string, PolyFeature[]>();
  let skipped = 0;
  for (const feature of features) {
    const bucket = bucketFor(feature);
    if (!bucket) {
      skipped++;
      continue;
    }
    let list = buckets.get(bucket);
    if (!list) {
      list = [];
      buckets.set(bucket, list);
    }
    list.push(feature);
  }
  if (skipped > 0) {
    console.warn(`  ⚠️  skipped ${skipped} features (no bucket id)`);
  }
  return buckets;
}

export function toFeatureCollection(features: PolyFeature[]): FeatureCollection {
  return { type: 'FeatureCollection', features };
}
