/**
 * Build native geohash crosswalk cells from H3 r5 coverage.
 *
 * A single centroid per H3 cell yields one p8 hash per cell, so p5–p7 rollups
 * never merge (all tiers show the same count). Sampling the cell footprint
 * (centroid + boundary) produces a proper geohash hierarchy on rollup.
 */

import { cellToBoundary, cellToLatLng } from 'h3-js';
import { expandH3CellId } from '@local-hosting/waystone/h3';
import { encodeGeohash } from '@local-hosting/waystone/core/geohash';
import type { GeohashToZips, H3ToZips } from './crosswalks.js';

function h3CellSamplePoints(h3Cell: string): Array<[number, number]> {
  const cellId = expandH3CellId(h3Cell);
  const points: Array<[number, number]> = [cellToLatLng(cellId)];
  for (const [lat, lng] of cellToBoundary(cellId, true)) {
    points.push([lat, lng]);
  }
  return points;
}

export function buildGeohashNativeFromH3(
  h3ToZips: H3ToZips,
  nativePrecision: number,
): GeohashToZips {
  const encode = encodeGeohash(nativePrecision);
  const byHash = new Map<string, Set<string>>();

  for (const [h3, zips] of Object.entries(h3ToZips)) {
    if (zips.length === 0) continue;
    try {
      for (const [lat, lng] of h3CellSamplePoints(h3)) {
        const hash = encode([lat, lng]);
        let bucket = byHash.get(hash);
        if (!bucket) {
          bucket = new Set<string>();
          byHash.set(hash, bucket);
        }
        for (const zip of zips) bucket.add(zip);
      }
    } catch {
      continue;
    }
  }

  const out: GeohashToZips = {};
  for (const [hash, bucket] of byHash) {
    out[hash] = [...bucket].sort();
  }
  return out;
}
