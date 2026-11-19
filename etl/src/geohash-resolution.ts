/**
 * Platform geohash precision — single source of truth (@doppler-group/fieldwise-shapes).
 *
 * p1–p5: coarse browse tiers (rollup from native).
 * p6: default map grid (parallel to H3 r1).
 * p7–p8: finer tiers rolled up from native index.
 * p8: native ZIP↔geohash index (from H3 r5 centroids).
 * p9–p12: finer tiers re-encoded from H3 r5 footprints.
 */

/** Valid geohash precision range (@local-hosting/geokit/core). */
export const GEOHASH_MIN_PRECISION = 1;
export const GEOHASH_MAX_PRECISION = 12;

/** Fieldwise map grid and default CDN browse tier. */
export const PLATFORM_GEOHASH_PRECISION = 6;

/** Native geohash precision for ZIP index (built from H3 r5 centroids). */
export const GEOHASH_ZIP_INDEX_PRECISION = 8;

/** CDN /gh/p{N}/… crosswalk tiers — full geohash range, rolled up or refined from p8. */
export const PLATFORM_GEOHASH_CROSSWALK_TIERS = Array.from(
  { length: GEOHASH_MAX_PRECISION - GEOHASH_MIN_PRECISION + 1 },
  (_, index) => GEOHASH_MIN_PRECISION + index
) as readonly number[];

/** CDN export cap — p7+ rollups and p9–p12 re-encode explode; parallel to H3 r6 cap. */
export const PLATFORM_GEOHASH_CROSSWALK_EXPORT_MAX = 6;

/** Resolutions materialized to /gh/p{N}/ during yarn dist. */
export const PLATFORM_GEOHASH_CROSSWALK_EXPORT_TIERS = PLATFORM_GEOHASH_CROSSWALK_TIERS.filter(
  (precision) => precision <= PLATFORM_GEOHASH_CROSSWALK_EXPORT_MAX
) as readonly number[];

export type PlatformGeohashCrosswalkTier = (typeof PLATFORM_GEOHASH_CROSSWALK_TIERS)[number];
