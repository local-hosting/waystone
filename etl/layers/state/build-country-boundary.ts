/**
 * Dissolve admin-1 boundaries into a single national outline for country browse.
 */

import type { GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { geojsonToTopology, topoMerge, unionAll } from '@doppler-group/geokit/core';
import type { GlobeCountry } from '../../../app/types/globe.js';
import { optimizeCdnOutlineGeometry } from '../../core/publish/cdn-outline-geometry.js';
import { capStateOutlineVertices } from './build-state-boundaries.js';
import { COUNTRY_OUTLINE_MAX_RING_POINTS } from '../../core/publish/globe-shape-vertex-budget.js';

const DIVISIONS_TOPO_OBJECT = 'divisions';

function normalizeMergedGeometry(geometry: MultiPolygon): Polygon | MultiPolygon {
  if (geometry.coordinates.length === 1) {
    return { type: 'Polygon', coordinates: geometry.coordinates[0]! };
  }
  return geometry;
}

function dissolveDivisionsWithTopology(
  collection: FeatureCollection<Polygon | MultiPolygon>
): Polygon | MultiPolygon | null {
  const features = collection.features.filter(
    (feature) =>
      feature.geometry &&
      (feature.geometry.type === 'Polygon' || feature.geometry.type === 'MultiPolygon')
  );
  if (features.length === 0) return null;

  const sorted = [...features].sort((left, right) =>
    String(left.id ?? left.properties?.stateCode ?? '').localeCompare(
      String(right.id ?? right.properties?.stateCode ?? '')
    )
  );

  try {
    const topology = geojsonToTopology({
      [DIVISIONS_TOPO_OBJECT]: {
        type: 'FeatureCollection',
        features: sorted,
      },
    });
    const layer = topology.objects[DIVISIONS_TOPO_OBJECT] as unknown as GeometryCollection | undefined;
    if (!layer || layer.type !== 'GeometryCollection') return null;

    const objects = (layer.geometries as Array<{ type?: string }>).filter(
      (geometry) => geometry.type === 'Polygon' || geometry.type === 'MultiPolygon'
    );
    if (objects.length === 0) return null;

    return normalizeMergedGeometry(
      topoMerge(topology, objects as Parameters<typeof topoMerge>[1])
    );
  } catch {
    const shells = sorted
      .map((feature) => feature.geometry)
      .filter((geometry: { type?: string }): geometry is Polygon | MultiPolygon => Boolean(geometry));
    return unionAll(shells);
  }
}

function capCountryOutlineVertices(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  return capStateOutlineVertices(geometry, COUNTRY_OUTLINE_MAX_RING_POINTS);
}

export function buildCountryBoundaryFeature(
  collection: FeatureCollection<Polygon | MultiPolygon>,
  country: GlobeCountry
): Feature<Polygon | MultiPolygon> {
  const dissolved = dissolveDivisionsWithTopology(collection);
  if (!dissolved) {
    throw new Error(`Unable to dissolve admin-1 boundaries for country ${country}`);
  }

  return {
    type: 'Feature',
    id: country,
    properties: {
      country,
      name: country === 'ca' ? 'Canada' : 'United States',
    },
    geometry: capCountryOutlineVertices(optimizeCdnOutlineGeometry(dissolved)),
  };
}
