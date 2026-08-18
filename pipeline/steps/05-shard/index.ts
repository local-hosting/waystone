/**
 * Shard — bucket GeoJSON features into platform-geo layer manifests.
 */

export {
  runShard,
  buildPlatformGeo,
  buildPlatformH3,
  PLATFORM_GEO_MANIFEST_LOCKER,
  type PlatformGeoManifestV1,
} from '../../src/stacks/compile-registry.js';
