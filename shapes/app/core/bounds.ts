import type { Bounds } from '../types/bounds.js';
import { getBounds } from '@local-hosting/waystone/core/bounds';

export type { Bounds };

export function boundsFromFeature(feature: GeoJSON.Feature): Bounds | null {
  if (!feature?.geometry) return null;
  return getBounds({ type: 'FeatureCollection', features: [feature] });
}

export function boundsFromFeatures(features: GeoJSON.Feature[]): Bounds | null {
  if (!features.length) return null;
  return getBounds({ type: 'FeatureCollection', features });
}
