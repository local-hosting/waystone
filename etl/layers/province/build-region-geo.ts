/**
 * Per-region DMA shape collections for CDN export.
 */

import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { listNielsenDmaShapes } from '../../adapters/nielsen/export.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import type { UsMapRegionId } from '../../src/types/us-map-regions.js';
import type { DmaRegionMap } from '../../src/crosswalk/dma-region.js';

export function dmaSlugsForRegion(
  regionId: UsMapRegionId,
  dmaRegionMap: DmaRegionMap
): string[] {
  return Object.entries(dmaRegionMap)
    .filter(([, region]) => region === regionId)
    .map(([slug]) => slug)
    .sort();
}

export function buildRegionShapeCollection(
  regionId: UsMapRegionId,
  dmaRegionMap: DmaRegionMap,
  sourceDir = nielsenAdapterPaths.data
): FeatureCollection {
  const slugs = new Set(dmaSlugsForRegion(regionId, dmaRegionMap));
  const shapes = listNielsenDmaShapes(sourceDir);
  const features: Feature[] = shapes
    .filter((s) => slugs.has(s.slug))
    .map((shape) => ({
      type: 'Feature' as const,
      id: shape.slug,
      properties: { slug: shape.slug, name: shape.name, region: regionId },
      geometry: shape.geometry as Geometry,
    }));
  return { type: 'FeatureCollection', features };
}
