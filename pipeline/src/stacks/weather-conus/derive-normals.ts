/**
 * Derive basic county climate normals from migration county shapes.
 * Placeholder until a dedicated NOAA/PRISM ingest lands.
 */

import { polygonCentroid } from '@corio-platforms/geokit';
import type { MigrationFeatureCollection } from '../../lockers/types/migration-catalog.js';
import type {
  WeatherCountyProperties,
  WeatherFeature,
  WeatherFeatureCollection,
} from '../../lockers/types/weather-catalog.js';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roughCountyNormals(lat: number): Omit<WeatherCountyProperties, 'fips' | 'dmaSlug'> {
  const avgHighF = clamp(Math.round(85 - Math.abs(lat - 35) * 0.9), 45, 98);
  const avgLowF = clamp(Math.round(avgHighF - 22 - Math.abs(lat - 35) * 0.15), 10, 75);
  const precipIn = clamp(Math.round(15 + Math.max(0, 45 - Math.abs(lat - 32)) * 0.7), 5, 60);
  return { avgHighF, avgLowF, precipIn };
}

function featureLatitude(
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon
): number {
  if (geometry.type === 'Polygon') {
    return polygonCentroid(geometry)?.[0] ?? 39;
  }
  const firstRing = geometry.coordinates[0];
  if (!firstRing) return 39;
  return polygonCentroid({ type: 'Polygon', coordinates: firstRing })?.[0] ?? 39;
}

export function deriveCountyNormalsFromMigration(
  migration: MigrationFeatureCollection
): WeatherFeatureCollection {
  const features: WeatherFeature[] = [];
  for (const feature of migration.features ?? []) {
    const lat = featureLatitude(feature.geometry);
    const normals = roughCountyNormals(lat);
    features.push({
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        fips: feature.properties.fips,
        dmaSlug: feature.properties.dmaSlug,
        ...normals,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}
