import type { LockerItemEntry } from './read-build.js';

/** Max serialized locker payload per sync unit (500 KB). */
export const LOCKER_SYNC_MAX_BYTES = 512_000;

function isChunkableRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Split one oversized map item into multiple under-budget locker items (same key). */
export function chunkLockerItemEntries(
  item: LockerItemEntry,
  maxBytes = LOCKER_SYNC_MAX_BYTES,
): LockerItemEntry[] {
  try {
    assertLockerItemsFit([item], maxBytes);
    return [item];
  } catch (err) {
    if (!isChunkableRecord(item.value)) {
      throw err;
    }
    const entries = Object.entries(item.value);
    if (entries.length === 0) {
      throw err;
    }

    const chunks: LockerItemEntry[] = [];
    let current: Record<string, unknown> = {};

    const flush = (): void => {
      if (Object.keys(current).length === 0) return;
      chunks.push({ key: item.key, value: { ...current } });
      current = {};
    };

    for (const [entryKey, entryVal] of entries) {
      const withEntry = { ...current, [entryKey]: entryVal };
      const candidate = { key: item.key, value: withEntry };
      try {
        assertLockerItemsFit([candidate], maxBytes);
        current = withEntry;
        continue;
      } catch {
        flush();
        const alone = { key: item.key, value: { [entryKey]: entryVal } };
        assertLockerItemsFit([alone], maxBytes);
        current = { [entryKey]: entryVal };
      }
    }
    flush();
    return chunks;
  }
}

export function estimateItemsBytes(items: LockerItemEntry[]): number {
  return Buffer.byteLength(JSON.stringify(items.map((i) => i.value)), 'utf8');
}

export function assertLockerSnapshotFits(
  items: LockerItemEntry[],
  maxBytes = LOCKER_SYNC_MAX_BYTES,
): void {
  const size = estimateItemsBytes(items);
  if (size > maxBytes) {
    throw new Error(
      `Locker snapshot is ${(size / 1024).toFixed(1)} KB (max ${(maxBytes / 1024).toFixed(1)} KB)`,
    );
  }
}

export function assertLockerItemsFit(
  items: LockerItemEntry[],
  maxBytes = LOCKER_SYNC_MAX_BYTES,
): void {
  for (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item.value), 'utf8');
    if (size > maxBytes) {
      throw new Error(
        `Locker item ${item.key} is ${(size / 1024).toFixed(1)} KB (max ${(maxBytes / 1024).toFixed(1)} KB)`,
      );
    }
  }
}
