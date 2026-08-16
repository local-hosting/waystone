/**
 * Shard — bucket rows/features into H3 cell lockers and stack manifests.
 */

export {
  runShard,
  buildDemographicsConus,
  buildPlatformGeo,
  buildPlatformH3,
  PLATFORM_GEO_MANIFEST_LOCKER,
  type PlatformGeoManifestV1,
} from '../../host/stacks/compile-registry.js';
