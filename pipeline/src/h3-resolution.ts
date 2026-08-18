/**
 * Platform H3 resolution — single source of truth (@doppler-group/fieldwise-shapes-build).
 *
 * r1: place pairing, locker shards, Fieldwise map grid (default CDN tier).
 * r2–r4: optional CDN crosswalk tiers between grid and native index.
 * r5: native ZIP↔H3 index (geokit zip-h3-index).
 */

/** Place sync, locker shards, Fieldwise map grid. */
export const PLATFORM_H3_RESOLUTION = 1;

/** Native zip-h3-index resolution (do not use for platform grid). */
export const H3_ZIP_INDEX_RESOLUTION = 5;

/** Crosswalk rollup resolution in georef compile (h3-r4-to-zips). */
export const PLATFORM_H3_REFERENCE_RESOLUTION = 4;

/** CDN /cell/r{N}/… crosswalk tiers rolled up from native r5 index. */
export const PLATFORM_H3_CROSSWALK_TIERS = [1, 2, 3, 4, 5] as const;

export type PlatformH3CrosswalkTier = (typeof PLATFORM_H3_CROSSWALK_TIERS)[number];

/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const VENUE_H3_RESOLUTION = PLATFORM_H3_RESOLUTION;

/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const PLACE_H3_RESOLUTION = PLATFORM_H3_RESOLUTION;
