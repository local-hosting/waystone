import type { Feature, Bounds } from '@doppler-group/geokit/types';
import { getBounds } from '@doppler-group/geokit/bounds';

export function boundsFromFeature(feature: Feature | GeoJSON.Feature): Bounds | null {
  if (!feature?.geometry) return null;
  return getBounds([feature as Feature]);
}

export function boundsFromFeatures(features: GeoJSON.Feature[]): Bounds | null {
  if (!features.length) return null;
  return getBounds({ type: 'FeatureCollection', features });
}
