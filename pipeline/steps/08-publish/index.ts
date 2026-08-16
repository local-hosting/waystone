/**
 * Publish — write `build/` artifacts to platform Trustbase lockers.
 */

export {
  runPublish,
  publishPlatformLockers,
  type PublishPlatformLockersOptions,
  type PublishPlatformLockersResult,
  type PublishLockerSummary,
} from '../../host/publish/index.js';
