/**
 * DMA PMTiles shard: proper georef shape keys (A), dedicated locker (B), catalog manifest ref (C).
 */

import {
  GEOREF_DMA_PMTILES_PART_LAYER,
  PLATFORM_LOCKER_KEYS,
  georefDmaPmtilesPartKey,
} from '../lockers/constants.js';
import type { LockerItemEntry } from './read-build.js';
import { LOCKER_SYNC_MAX_BYTES } from './locker-size-budget.js';
import {
  GEOREF_DMA_PMTILES_LAYER,
  GEOREF_DMA_PMTILES_PART_LAYER_PATH,
  type GeorefDmaPmtilesBuilt,
  type GeorefDmaPmtilesManifest,
  type GeorefDmaPmtilesPart,
} from '../types/georef-dma-pmtiles.js';

const PMTILES_PART_BASE64_MAX_CHARS = 350_000;

export function splitPmtilesIntoParts(
  bytes: Buffer,
  meta: {
    minzoom: number;
    maxzoom: number;
    featureCount: number;
  },
  resolve?: { lockerName?: string; lockerDid?: string; gatewayUrl?: string }
): GeorefDmaPmtilesBuilt {
  const base64 = bytes.toString('base64');
  const parts: GeorefDmaPmtilesPart[] = [];
  for (let index = 0, offset = 0; offset < base64.length; index++) {
    const slice = base64.slice(offset, offset + PMTILES_PART_BASE64_MAX_CHARS);
    parts.push({ encoding: 'base64', index, data: slice });
    offset += PMTILES_PART_BASE64_MAX_CHARS;
  }

  const manifest: GeorefDmaPmtilesManifest = {
    format: 'pmtiles',
    sourceLayer: GEOREF_DMA_PMTILES_LAYER,
    minzoom: meta.minzoom,
    maxzoom: meta.maxzoom,
    bytes: bytes.byteLength,
    featureCount: meta.featureCount,
    encoding: 'locker-shard',
    lockerName: resolve?.lockerName ?? 'geo-region-unknown',
    partCount: parts.length,
    partLayerPath: GEOREF_DMA_PMTILES_PART_LAYER_PATH,
    ...(resolve?.lockerDid ? { lockerDid: resolve.lockerDid } : {}),
    ...(resolve?.gatewayUrl ? { gatewayUrl: resolve.gatewayUrl.trim() } : {}),
  };

  return { manifest, parts };
}

export function georefDmaPmtilesShardItems(built: GeorefDmaPmtilesBuilt): LockerItemEntry[] {
  return built.parts.map((part) => ({
    key: georefDmaPmtilesPartKey(part.index),
    value: part,
  }));
}

export function georefDmaPmtilesCatalogItem(
  built: GeorefDmaPmtilesBuilt,
  resolve?: { lockerDid?: string; gatewayUrl?: string }
): LockerItemEntry {
  const manifest: GeorefDmaPmtilesManifest = {
    ...built.manifest,
    ...(resolve?.lockerDid ? { lockerDid: resolve.lockerDid } : {}),
    ...(resolve?.gatewayUrl ? { gatewayUrl: resolve.gatewayUrl.trim() } : {}),
  };
  return { key: PLATFORM_LOCKER_KEYS.georefDmaPmtiles, value: manifest };
}

export function assertPmtilesShardItemsFit(items: LockerItemEntry[], maxBytes = LOCKER_SYNC_MAX_BYTES): void {
  for (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item.value), 'utf8');
    if (size > maxBytes) {
      throw new Error(
        `PMTiles shard item ${item.key} is ${(size / 1_048_576).toFixed(2)} MB (max ${(maxBytes / 1_048_576).toFixed(2)} MB)`
      );
    }
  }
}

export { GEOREF_DMA_PMTILES_PART_LAYER };
