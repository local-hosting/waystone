/**
 * Dissolve admin-1 boundaries into a single national outline for country browse.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { unionAll } from '@local-hosting/waystone/core';
import type { GlobeCountry } from '../../../app/types/globe.js';
import { countryOutlineName } from '../../../src/types/country-taxonomy.js';
import {
  capAdmin1OutlineVertices,
  keepLargestPolygonPart,
  trimMultipolygonForCdn,
} from '../../core/publish/admin1-outline-geometry.js';
import { optimizeCdnOutlineGeometry } from '../../core/publish/cdn-outline-geometry.js';

function dissolveAdminDivisions(
  collection: FeatureCollection<Polygon | MultiPolygon>,
  country: GlobeCountry
): Polygon | MultiPolygon | null {
  const shells = collection.features
    .map((feature) => feature.geometry)
    .filter((geometry): geometry is Polygon | MultiPolygon => Boolean(geometry));
  if (shells.length === 0) return null;

  const dissolved = unionAll(shells);
  if (!dissolved) return null;

  // UK union can yield many island fragments with self-intersecting rings — use mainland for browse.
  if (country === 'gb' && dissolved.type === 'MultiPolygon') {
    return keepLargestPolygonPart(dissolved);
  }

  // Canada spans disconnected coasts and Arctic archipelago — keep major landmass parts.
  if (country === 'ca' && dissolved.type === 'MultiPolygon') {
    return trimMultipolygonForCdn(dissolved);
  }

  if (country === 'jp' && dissolved.type === 'MultiPolygon') {
    return trimMultipolygonForCdn(dissolved);
  }

  return dissolved;
}

function capCountryOutlineVertices(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  return capAdmin1OutlineVertices(geometry);
}

export function buildCountryBoundaryFeature(
  collection: FeatureCollection<Polygon | MultiPolygon>,
  country: GlobeCountry
): Feature<Polygon | MultiPolygon> {
  const dissolved = dissolveAdminDivisions(collection, country);
  if (!dissolved) {
    throw new Error(`Unable to dissolve admin-1 boundaries for country ${country}`);
  }

  return {
    type: 'Feature',
    id: country,
    properties: {
      country,
      name: countryOutlineName(country),
    },
    geometry: capCountryOutlineVertices(optimizeCdnOutlineGeometry(dissolved)),
  };
}
