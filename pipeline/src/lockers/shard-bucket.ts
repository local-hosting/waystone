/**
 * Locker CRDT shard bucket from alias slug (first three letters).
 *
 * `magic-walnut-dip-NAeh` → `mag/magic-walnut-dip-NAeh.crdt`
 */

import { join } from 'node:path';

export function lockerAliasShardBucket(slug: string): string {
  const trimmed = slug.trim();
  if (!trimmed) {
    return 'loc';
  }
  return trimmed.slice(0, 3).toLowerCase();
}

export function lockerCrdtPathInAliasBucket(userRoot: string, slug: string): string {
  return join(userRoot, lockerAliasShardBucket(slug), `${slug}.crdt`);
}
