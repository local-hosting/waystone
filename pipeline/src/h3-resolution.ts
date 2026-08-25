/**
 * Platform H3 resolution — single source of truth (@doppler-group/fieldwise-shapes).
 *
 * r0: coarse global hero tier (CDN crosswalk rollup).
 * r1: place pairing, Fieldwise map grid (default CDN tier).
 * r2–r4: optional CDN crosswalk tiers between grid and native index.
 * r5: native ZIP↔H3 index (geokit zip-h3-index).
 * r6–r15: finer CDN crosswalk tiers refined from native r5 index.
 */

/** Valid H3 resolution range (h3-js). */
export const H3_MIN_RESOLUTION = 0;
export const H3_MAX_RESOLUTION = 15;

/** Coarse global hero / low-zoom DMA tier. */
export const PLATFORM_H3_HERO_RESOLUTION = 0;

/** Place sync and Fieldwise map grid. */
export const PLATFORM_H3_RESOLUTION = 1;

/** Native zip-h3-index resolution (do not use for platform grid). */
export const H3_ZIP_INDEX_RESOLUTION = 5;

/** Crosswalk rollup resolution in crosswalk compile (h3-r4-to-zips). */
export const PLATFORM_H3_REFERENCE_RESOLUTION = 4;

/** CDN /h3/r{N}/… crosswalk tiers — full h3-js range, rolled up or refined from r5. */
export const PLATFORM_H3_CROSSWALK_TIERS = Array.from(
  { length: H3_MAX_RESOLUTION - H3_MIN_RESOLUTION + 1 },
  (_, index) => H3_MIN_RESOLUTION + index
) as readonly number[];

/** CDN export cap — r8+ refine explodes (r8 ≈ 5.8M CONUS cells); resolve API still supports r8–r15. */
export const PLATFORM_H3_CROSSWALK_EXPORT_MAX = 7;

/** Resolutions materialized to /h3/r{N}/ during yarn dist. */
export const PLATFORM_H3_CROSSWALK_EXPORT_TIERS = PLATFORM_H3_CROSSWALK_TIERS.filter(
  (resolution) => resolution <= PLATFORM_H3_CROSSWALK_EXPORT_MAX
) as readonly number[];

export type PlatformH3CrosswalkTier = (typeof PLATFORM_H3_CROSSWALK_TIERS)[number];

/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const VENUE_H3_RESOLUTION = PLATFORM_H3_RESOLUTION;

/** @deprecated Use PLATFORM_H3_RESOLUTION */
export const PLACE_H3_RESOLUTION = PLATFORM_H3_RESOLUTION;
